import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNudge } from "@/lib/nudge/store";
import { aiGenerate } from "@/lib/nudge/ai.functions";
import { AWKWARD_NUDGE, UNRECEPTIVE_NUDGE, BREAK_TITLE, BREAK_MESSAGE, SAFETY_MESSAGE, ROOM_FEEDBACK, roomSituations, needsSafetyFallback, feedbackDestination, roomContext, roomFallback, roomNudgeSchema, smallerLevel, type RoomFeedback, type RoomMode, type RoomNudge, type RoomSituation } from "@/lib/nudge/room-content";
import { CardLabel, DemoBanner, GhostButton, PrimaryButton, Wordmark } from "@/components/nudge/ui";

export const Route = createFileRoute("/room/$id")({
  head: () => ({ meta: [
    { title: "In-Room Nudge — One manageable next move" },
    { name: "description", content: "A calm next move for the moment you’re in, with optional conversation cues and smaller steps." },
    { property: "og:title", content: "In-Room Nudge — One manageable next move" },
    { property: "og:description", content: "A calm next move for the moment you’re in, with optional conversation cues and smaller steps." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Room,
});

type View = "situations" | "nudge" | "feedback" | "worked" | "break" | "done" | "safety";
function Room() {
  const { id } = Route.useParams();
  const { events, profile, hydrated, isDemo } = useNudge();
  const event = events.find((e) => e.id === id);
  const [view, setView] = useState<View>("situations");
  const [situation, setSituation] = useState<RoomSituation>("arrived");
  const [customOpen, setCustomOpen] = useState(false);
  const [selected, setSelected] = useState<RoomSituation | null>(null);
  const [description, setDescription] = useState("");
  const [nudge, setNudge] = useState<RoomNudge>(roomFallback("arrived"));
  const [level, setLevel] = useState(0);
  const [strategy, setStrategy] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [feedbackKind, setFeedbackKind] = useState<RoomFeedback | null>(null);
  const generation = useRef(0);
  useEffect(() => () => { generation.current += 1; }, []);

  const cancelUpdate = () => { generation.current += 1; setLoading(false); setStatus(""); };
  const chooseSituations = () => { cancelUpdate(); setView("situations"); setFeedbackKind(null); setSelected(null); };
  const request = async (s: RoomSituation, mode: RoomMode = "initial", nextLevel = 0, nextStrategy = 0) => {
    if (!event) return;
    if (s === "other" && needsSafetyFallback(description)) {
      cancelUpdate(); setView("safety"); return;
    }
    const previous = mode === "initial" ? null : nudge;
    const fallback = mode === "awkward" ? AWKWARD_NUDGE : mode === "unreceptive" ? UNRECEPTIVE_NUDGE : roomFallback(s, nextLevel, nextStrategy);
    const token = ++generation.current;
    setSituation(s); setLevel(nextLevel); setStrategy(nextStrategy); setNudge(fallback); setView("nudge"); setStatus("");
    if (isDemo) { setLoading(false); return; }
    setLoading(true);
    try {
      const result = await aiGenerate({ data: { kind: "nudge", context: roomContext(event, profile, s, description, mode, nextLevel, nextStrategy, previous, fallback) } });
      if (token !== generation.current) return;
      if (!result.ok) { setStatus(result.error); return; }
      const parsed = roomNudgeSchema.safeParse(JSON.parse(result.json));
      if (!parsed.success) { setStatus("Using a ready-made nudge for now."); return; }
      // Progressive smaller steps have a fixed effort ceiling; no generated action may increase it.
      if (mode === "smaller") {
        setNudge({ ...fallback, forNow: parsed.data.forNow });
      } else setNudge(parsed.data);
    } catch {
      if (token === generation.current) setStatus("Using a ready-made nudge for now.");
    } finally { if (token === generation.current) setLoading(false); }
  };
  const feedback = (value: RoomFeedback) => {
    cancelUpdate(); setFeedbackKind(value);
    const destination = feedbackDestination(value);
    if (destination === "situations") return chooseSituations();
    if (destination === "worked") return setView("worked");
    void request(situation, destination);
  };
  if (!hydrated) return <div className="min-h-screen bg-background" />;
  if (!event) return <div className="min-h-screen bg-background p-6 text-foreground">Event not found. <Link to="/" className="text-primary">Back to events</Link></div>;
  const situations = roomSituations(event, description);

  return <div className="min-h-screen bg-background text-foreground">
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-8 pt-5">
      <DemoBanner />
      <header className="flex items-center justify-between gap-3">
        <Wordmark />
        <Link to="/prep/$id" params={{ id }} aria-label="Back to quick prep" title="Back to quick prep" className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground"><X className="h-5 w-5" /></Link>
      </header>
      <p className="mt-2 text-sm text-muted-foreground">At {event.name}</p>
      {isDemo && <p className="mt-2 text-xs text-muted-foreground">Fictional event · Fixed sample nudges</p>}

      {view === "situations" && <section className="mt-7 animate-rise">
        <h1 className="font-display text-3xl">Need a nudge?</h1>
        <p className="mt-2 text-base text-muted-foreground">What’s happening right now?</p>
        <div className="mt-6 space-y-2.5">
          {situations.map((s) => <div key={s.id}>
            <GhostButton className={`flex min-h-14 items-center justify-between gap-3 px-4 py-3.5 text-left text-sm leading-snug ${selected === s.id ? "border-primary/40 bg-primary/5" : ""}`} onClick={() => { setSelected(s.id); if (s.id === "other") setCustomOpen(!customOpen); }} aria-pressed={selected === s.id} aria-expanded={s.id === "other" ? customOpen : undefined}>
              <span>{s.label}</span>{selected === s.id ? <Check className="h-4 w-4 shrink-0 text-primary" /> : <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
            </GhostButton>
            {s.id === "other" && customOpen && <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); if (description.trim()) void request("other"); }}>
              <label htmlFor="room-description" className="text-sm text-muted-foreground">Tell Nudge what’s happening…</label>
              <textarea id="room-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} rows={3} className="w-full resize-y rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:border-primary" />
              <PrimaryButton type="submit" disabled={!description.trim()}>Give me a nudge</PrimaryButton>
            </form>}
          </div>)}
        </div>
        {selected && selected !== "other" && <PrimaryButton className="mt-4" onClick={() => void request(selected)}>Give me a nudge</PrimaryButton>}
        <div className="mt-6 border-t border-border pt-3"><GhostButton className="border-0 bg-transparent text-muted-foreground" onClick={() => { cancelUpdate(); setView("break"); }}>Take a break</GhostButton></div>
      </section>}

      {view === "nudge" && <section className="mt-6 animate-rise">
        <GhostButton onClick={chooseSituations} className="inline-flex w-auto items-center gap-1 border-0 bg-transparent px-0 py-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />Back to situations</GhostButton>
        <p className="mt-3 text-sm text-muted-foreground">{situation === "other" ? description : situations.find((s) => s.id === situation)?.label}</p>
        {feedbackKind === "awkward" && <p className="mt-3 text-sm text-muted-foreground">That doesn’t mean it went wrong.</p>}
        {feedbackKind === "unreceptive" && <p className="mt-3 text-sm text-muted-foreground">That happens. You can move on.</p>}
        <div className="mt-6 border-b border-border pb-6" aria-live="polite" aria-busy={loading}>
          <CardLabel>Your next move</CardLabel>
          <h1 className="text-[22px] font-semibold leading-snug">{nudge.nextMove}</h1>
          <div className="mt-6"><CardLabel>Conversation cue</CardLabel><p className="text-[15px] leading-relaxed">{nudge.cue}</p>
            {nudge.example && <div className="mt-3 border-l-2 border-primary/30 pl-4"><p className="text-xs text-muted-foreground">If you need an opener:</p><p className="mt-1 text-[15px] leading-relaxed">“{nudge.example}”</p></div>}
          </div>
          <div className="mt-6"><CardLabel>For now</CardLabel><p className="text-sm leading-relaxed text-muted-foreground">{nudge.forNow}</p></div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <GhostButton disabled={level >= 2} onClick={() => void request(situation, "smaller", smallerLevel(level), strategy)} className="border-primary/25 bg-primary/5 px-2 disabled:opacity-50">Smaller step</GhostButton>
          <GhostButton onClick={() => { setFeedbackKind(null); void request(situation, "alternative", 0, strategy + 1); }} className="px-2">Another way</GhostButton>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <GhostButton onClick={() => { cancelUpdate(); setView("feedback"); }} className="border-0 bg-transparent px-2 text-sm">I tried this</GhostButton>
          <GhostButton onClick={() => { cancelUpdate(); setView("break"); }} className="border-0 bg-transparent px-2 text-sm text-muted-foreground">Take a break</GhostButton>
        </div>
        {feedbackKind === "unreceptive" && <GhostButton onClick={chooseSituations} className="mt-3">Give me another nudge</GhostButton>}
        {level >= 2 && <p className="mt-3 text-center text-xs text-muted-foreground">No need to make this any smaller. You can pause here.</p>}
        {(loading || status) && <p role="status" className="mt-4 text-xs leading-relaxed text-muted-foreground">{loading ? "This ready-made step is here while Nudge tailors it." : status}</p>}
      </section>}

      {view === "feedback" && <section className="mt-8 animate-rise">
        <h1 className="font-display text-3xl">What happened?</h1>
        <div className="mt-6 space-y-3">{ROOM_FEEDBACK.map((f) => <GhostButton key={f.id} onClick={() => feedback(f.id)} className="text-left">{f.label}</GhostButton>)}</div>
        <GhostButton className="mt-4 border-0 bg-transparent text-muted-foreground" onClick={() => setView("nudge")}>Back to this nudge</GhostButton>
      </section>}
      {view === "worked" && <section className="mt-10 animate-rise">
        <h1 className="font-display text-3xl">Stay with it.</h1>
        <p className="mt-4 text-base leading-relaxed">Nice. Stay with the conversation rather than thinking about the next person yet.</p>
        <div className="mt-7 space-y-3"><GhostButton onClick={() => { setFeedbackKind(null); void request("stalled"); }}>Conversation stalled</GhostButton><GhostButton onClick={chooseSituations}>Ready for another nudge</GhostButton><PrimaryButton onClick={() => setView("done")}>I’m good for now</PrimaryButton></div>
      </section>}
      {view === "break" && <section className="mt-10 animate-rise">
        <h1 className="font-display text-3xl">{BREAK_TITLE}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{BREAK_MESSAGE}</p>
        <PrimaryButton className="mt-8" onClick={chooseSituations}>Give me another nudge</PrimaryButton>
      </section>}
      {view === "safety" && <section className="mt-10">
        <h1 className="font-display text-3xl">Your safety comes first</h1>
        <p className="mt-4 whitespace-pre-wrap text-sm text-muted-foreground">{description}</p>
        <p role="status" className="mt-4 text-base leading-relaxed">{SAFETY_MESSAGE}</p>
        <GhostButton className="mt-8" onClick={chooseSituations}>Back to situations</GhostButton>
      </section>}
      {view === "done" && <section className="mt-10 animate-rise"><h1 className="font-display text-3xl">Be here for now.</h1><p className="mt-4 text-base text-muted-foreground">Leave Nudge aside. Come back if you want a next step.</p><GhostButton className="mt-8" onClick={chooseSituations}>Give me another nudge</GhostButton></section>}
      {isDemo && view !== "safety" && <Link to="/demo/after" className="mt-8 block border-t border-border pt-5 text-center text-sm font-semibold text-primary">Fast-forward: after the event →</Link>}
    </main>
  </div>;
}
