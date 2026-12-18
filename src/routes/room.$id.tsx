import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, NotebookPen, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { aiGenerate } from "@/lib/nudge/ai.functions";
import { BREAK_TITLE, BREAK_MESSAGE, SAFETY_MESSAGE, ROOM_FEEDBACK, CUSTOM_ROOM_QUESTION, customRoomFallback, eventGroundedRoomFallback, isConcreteCustomNudge, roomSituations, needsSafetyFallback, feedbackDestination, roomContext, roomFallback, roomNudgeSchema, smallerLevel, personalizeRoomNudge, roomSafetyContext, type RoomFeedback, type RoomMode, type RoomNudge, type RoomSituation } from "@/lib/nudge/room-content";
import { BottomNav, CardLabel, DemoBanner, GhostButton, PrepLine, PrimaryButton, ProfileLink, Wordmark } from "@/components/nudge/ui";
import { fallbackPrep } from "@/lib/nudge/content";
import { DEMO_EVENT_ID, DEMO_STORY, demoGroupNudge } from "@/lib/nudge/demo";
import { ConversationCaptureScreen } from "@/components/nudge/conversation-capture";

export const Route = createFileRoute("/room/$id")({
  head: () => ({ meta: [
    { title: "Coach — Nudge" },
    { name: "description", content: "A calm next move for the moment you’re in, with natural conversation cues and smaller steps." },
    { property: "og:title", content: "Coach — Nudge" },
    { property: "og:description", content: "A calm next move for the moment you’re in, with natural conversation cues and smaller steps." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Room,
});

type View = "situations" | "clarify" | "nudge" | "feedback" | "worked" | "awkward" | "unreceptive" | "break" | "done" | "safety" | "capture";
function Room() {
  const { id } = Route.useParams();
  const { events, profile, hydrated, isDemo, demoJourney } = useNudge();
  const nav = useNavigate();
  const guided = isDemo && demoJourney?.mode === "guided";
  const event = events.find((e) => e.id === id);
  useEffect(() => {
    if (!hydrated || !event) return;
    actions.setActive(event.id);
    if (!isDemo && event.sourceText && event.prep && !event.prep.secondIsSpeaker && typeof actions.updateEvent === "function") {
      const refreshed = fallbackPrep(profile, event.type, event);
      if (refreshed.secondIsSpeaker) {
        const preservedGoal = event.prep.goalTonight ?? refreshed.goalTonight;
        actions.updateEvent(event.id, {
          prep: {
            ...refreshed,
            ...(preservedGoal !== undefined ? { goalTonight: preservedGoal } : {}),
          },
        });
      }
    }
  }, [hydrated, event?.id]);
  const [view, setView] = useState<View>("situations");
  const [hasChosenSituation, setHasChosenSituation] = useState(false);
  const [situation, setSituation] = useState<RoomSituation>("arrived");
  const [customOpen, setCustomOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [clarification, setClarification] = useState("");
  const [addedContext, setAddedContext] = useState("");
  const [contextDraft, setContextDraft] = useState("");
  const [contextOpen, setContextOpen] = useState(false);
  const [safetyText, setSafetyText] = useState("");
  const [situationQuestion, setSituationQuestion] = useState("Pick what’s happening for one small next step.");
  const [nudge, setNudge] = useState<RoomNudge>(roomFallback("arrived"));
  const [level, setLevel] = useState(0);
  const [strategy, setStrategy] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [feedbackKind, setFeedbackKind] = useState<RoomFeedback | null>(null);
  const generation = useRef(0);
  useEffect(() => () => { generation.current += 1; }, []);

  const cancelUpdate = () => { generation.current += 1; setLoading(false); setStatus(""); };
  const openCapture = () => { cancelUpdate(); setView("capture"); };
  const chooseSituations = (question = "Pick what’s happening for one small next step.") => { cancelUpdate(); setView("situations"); setSituation("arrived"); setNudge(roomFallback("arrived")); setLevel(0); setStrategy(0); setCustomOpen(false); setDescription(""); setSafetyText(""); setFeedbackKind(null); setAddedContext(""); setContextDraft(""); setContextOpen(false); setSituationQuestion(question); };
  const request = async (s: RoomSituation, mode: RoomMode = "initial", nextLevel = 0, nextStrategy = 0, context = mode === "initial" ? "" : addedContext, customDescription = description) => {
    if (!event) return;
    const safetyContext = roomSafetyContext(s, customDescription, context);
    if (needsSafetyFallback(safetyContext)) {
      cancelUpdate(); setSafetyText(safetyContext); setView("safety"); return;
    }
    const previous = mode === "initial" ? null : nudge;
    const reportedOutcome = mode === "initial" ? null : feedbackKind;
    const custom = s === "other" && nextLevel === 0 && (mode === "initial" || mode === "context");
    const concreteFallback = custom ? customRoomFallback([customDescription, context].join("\n")) : null;
    const fallback =
      isDemo && s === "groups" && mode !== "context" && !reportedOutcome
        ? demoGroupNudge(nextLevel, nextStrategy)
        : concreteFallback ??
          (mode === "context"
            ? nudge
            : reportedOutcome === "unreceptive" && mode === "alternative"
              ? roomFallback("alone", 0, 1)
              : eventGroundedRoomFallback(event, profile, s, nextLevel, nextStrategy));
    const token = ++generation.current;
    setSituation(s); setLevel(nextLevel); setStrategy(nextStrategy); setNudge(fallback); setView(custom && !concreteFallback ? "clarify" : "nudge"); setClarification(""); setStatus(""); setFeedbackKind(null); setContextOpen(false); setAddedContext(context); setContextDraft(context);
    if (mode === "smaller" || isDemo) { setLoading(false); if (isDemo && mode === "context") setStatus("Context kept for this sample; demo nudges use fixed wording."); return; }
    setLoading(true);
    try {
      const result = await aiGenerate({ data: { kind: "nudge", context: roomContext(event, profile, s, customDescription, mode, nextLevel, nextStrategy, previous, fallback, context, reportedOutcome) } });
      if (token !== generation.current) return;
      if (!result.ok) {
        if (result.error !== "Live coaching AI is not configured yet.") setStatus(result.error);
        return;
      }
      const parsed = roomNudgeSchema.safeParse(JSON.parse(result.json));
      if (!parsed.success) { setStatus("Using a ready-made nudge for now."); return; }
      if (custom && !isConcreteCustomNudge(parsed.data)) return;
      setNudge(nextLevel > 0 ? fallback : personalizeRoomNudge(s, mode, fallback, parsed.data));
      setView("nudge");
    } catch {
      if (token === generation.current) setStatus("Using a ready-made nudge for now.");
    } finally { if (token === generation.current) setLoading(false); }
  };
  const feedback = (value: RoomFeedback) => {
    cancelUpdate(); setFeedbackKind(value);
    const destination = feedbackDestination(value);
    if (destination === "situations") return chooseSituations(value === "again" ? "What’s happening now?" : "Pick what’s happening for one small next step.");
    setView(destination);
  };
  if (!hydrated) return <div className="min-h-screen bg-background" />;
  if (!event) return <div className="min-h-screen bg-background p-6 text-foreground">Event not found. <Link to="/" className="text-primary">Back to events</Link></div>;
  const situations = roomSituations(event, description);
  const savedPeopleCount = event.conversations?.length ?? 0;

  return <div className="min-h-screen bg-background text-foreground">
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-28 pt-5">
      <DemoBanner />
      {guided && <p className="mb-3 text-xs font-semibold text-primary">{view === "capture" ? "3 of 3 · AFTER" : "2 of 3 · DURING"}</p>}
      <header className="flex items-center justify-between gap-3">
        <Wordmark />
        <div className="flex items-center gap-1">
          {view === "capture" ? (
            <GhostButton onClick={() => chooseSituations()} aria-label="Close conversation capture" className="flex h-11 w-11 items-center justify-center border-0 bg-transparent p-0 text-muted-foreground"><X className="h-5 w-5" /></GhostButton>
          ) : guided ? (
            <Link to="/prep/$id" params={{ id }} aria-label="Back to quick prep" title="Back to quick prep" className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground"><X className="h-5 w-5" /></Link>
          ) : null}
          <ProfileLink />
        </div>
      </header>
      {!guided && view !== "capture" && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <Link to="/" className="inline-flex min-h-10 items-center text-xs font-medium text-muted-foreground hover:text-foreground">← Events</Link>
          <div className="inline-flex rounded-full border border-border bg-card p-1 text-xs font-medium">
            <Link to="/prep/$id" params={{ id }} className="rounded-full px-3 py-1 text-muted-foreground hover:text-foreground">Prep · Before</Link>
            <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground">Coach · At event</span>
          </div>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{event.name}</p>
        {!guided && view !== "capture" && savedPeopleCount > 0 && (
          <Link
            to="/conversations"
            search={{ event: event.id }}
            className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/[0.06] px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/10"
          >
            <Users className="h-3 w-3" />
            People met here ({savedPeopleCount}) →
          </Link>
        )}
      </div>
      {isDemo && <p className="mt-2 text-xs text-muted-foreground">Fictional event · Fixed sample nudges</p>}

      {view === "situations" && <section className="mt-6 animate-rise">
        <h1 className="font-display text-3xl">Need a nudge?</h1>
        <p className="mt-1.5 text-base text-muted-foreground">{situationQuestion}</p>
        {guided && !hasChosenSituation && <p className="mt-2 text-sm text-muted-foreground">Tap the situation that best matches Maya’s moment.</p>}

        {/* Quick conversation capture card right near the top when not in guided step 2 */}
        {!guided && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/[0.05] px-4 py-3">
            <p className="min-w-0 text-xs leading-relaxed text-muted-foreground">
              Save key details from a conversation for People and Follow-ups.
            </p>
            <GhostButton
              onClick={openCapture}
              className="inline-flex min-h-10 w-auto shrink-0 items-center gap-1.5 rounded-xl border-primary/35 bg-background px-3.5 py-2 text-xs font-semibold text-primary hover:bg-primary/10"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              Record a conversation
            </GhostButton>
          </div>
        )}

        <div className="mt-5 space-y-2">
          {situations.map((s) => (
            <div key={s.id}>
              {guided && !hasChosenSituation && s.id === "groups" && (
                <p className="mb-1 text-xs leading-relaxed text-muted-foreground">Demo next · Maya sees everyone already in groups</p>
              )}
              <GhostButton
                className={`flex min-h-13 items-center justify-between gap-3 px-4 py-3 text-left text-sm leading-snug ${
                  guided && s.id === "groups"
                    ? "border-primary/50 bg-primary/5"
                    : s.id === "other"
                      ? "text-muted-foreground hover:text-foreground"
                      : ""
                }`}
                onClick={() => {
                  setHasChosenSituation(true);
                  if (s.id === "other") setCustomOpen(!customOpen);
                  else void request(s.id);
                }}
                aria-expanded={s.id === "other" ? customOpen : undefined}
              >
                <span>{s.label}</span>
                <ChevronRight className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${s.id === "other" && customOpen ? "rotate-90" : ""}`} />
              </GhostButton>
              {s.id === "other" && customOpen && (
                <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); if (description.trim()) void request("other"); }}>
                  <label htmlFor="room-description" className="text-sm text-muted-foreground">Tell Nudge what’s happening…</label>
                  <textarea id="room-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} rows={3} className="w-full resize-y rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:border-primary" />
                  <PrimaryButton type="submit" disabled={!description.trim()}>Show me one next step</PrimaryButton>
                </form>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 border-t border-border pt-3"><GhostButton className="border-0 bg-transparent text-muted-foreground" onClick={() => { cancelUpdate(); setView("break"); }}>Take a break</GhostButton></div>
        {guided && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">Finished a conversation?</p>
            <GhostButton onClick={openCapture} className="mt-1 min-h-11 w-auto border-0 bg-transparent px-0 text-sm text-primary">Record a conversation</GhostButton>
          </div>
        )}
      </section>}

      {view === "nudge" && <section className="mt-6 animate-rise">
        <div className="flex items-start justify-between gap-3"><p className="min-w-0 break-words text-sm text-muted-foreground">{situation === "other" ? description : situations.find((s) => s.id === situation)?.label}</p><GhostButton onClick={() => chooseSituations()} aria-label="Change situation" className="-my-3 flex min-h-11 w-auto shrink-0 items-center border-0 bg-transparent px-0 py-0 text-sm text-primary">Change</GhostButton></div>
        <div className="mt-6 border-b border-border pb-6" aria-live="polite" aria-busy={loading}>
          <CardLabel>Try this now</CardLabel>
          <h1 className="text-[22px] font-semibold leading-snug">{nudge.nextMove}</h1>
          <div className="mt-6">
            <CardLabel>Conversation cue</CardLabel>
            <p className="text-[15px] leading-relaxed">{nudge.cue}</p>
            {nudge.example && (
              <div className="mt-3">
                <p className="mb-1 text-xs text-muted-foreground">If you need words:</p>
                <PrepLine quiet text={nudge.example} />
              </div>
            )}
          </div>
          <div className="mt-6"><CardLabel>For now</CardLabel><p className="text-sm leading-relaxed text-muted-foreground">{nudge.forNow}</p></div>
        </div>
        <div className="mt-5"><CardLabel>Need a different Nudge?</CardLabel>
          {level >= 2 && <p className="mb-3 text-sm text-muted-foreground">This is the smallest step for now.</p>}
          <div className={level >= 2 ? "" : "grid grid-cols-2 gap-3"}>
            {level < 2 && <GhostButton onClick={() => void request(situation, "smaller", smallerLevel(level), strategy)} className="px-2 text-sm">Make it smaller</GhostButton>}
            <GhostButton onClick={() => void request(situation, "alternative", 0, strategy + 1)} className="px-2 text-sm">Try another way</GhostButton>
          </div>
          {guided && situation === "groups" && strategy === 0 && <p className="mt-2 text-xs text-muted-foreground">{level > 0 ? "Demo tip · Now try a different strategy" : "Demo tip · See how Nudge lowers the effort"}</p>}
          <GhostButton onClick={() => setContextOpen(!contextOpen)} aria-expanded={contextOpen} className="mt-2 w-auto border-0 bg-transparent px-0 text-sm text-muted-foreground">Not quite? Add context</GhostButton>
          {contextOpen && <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); if (contextDraft.trim()) void request(situation, "context", level, strategy, contextDraft); }}>
            <label htmlFor="room-context" className="text-sm text-muted-foreground">What did Nudge miss?</label>
            <textarea id="room-context" value={contextDraft} onChange={(e) => setContextDraft(e.target.value)} maxLength={300} rows={2} className="w-full resize-y rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:border-primary" />
            <GhostButton type="submit" disabled={!contextDraft.trim()}>Update my Nudge</GhostButton>
          </form>}
        </div>
        <div className="mt-6 border-t border-border pt-5"><CardLabel>When you’re back</CardLabel><PrimaryButton onClick={() => { cancelUpdate(); setView("feedback"); }}>I tried it</PrimaryButton></div>
        <GhostButton onClick={() => { cancelUpdate(); setView("break"); }} className="mt-3 border-0 bg-transparent text-sm text-muted-foreground">Take a break</GhostButton>
        {situation === "touch" && <GhostButton onClick={openCapture} className="mt-3 min-h-11 border-0 bg-transparent text-sm text-primary">Record a conversation</GhostButton>}
        {(loading || status) && <p role="status" className="mt-4 text-xs leading-relaxed text-muted-foreground">{loading ? "This ready-made step is here while Nudge tailors it." : status}</p>}
      </section>}

      {view === "clarify" && <section className="mt-6 animate-rise">
        <p className="break-words text-sm text-muted-foreground">{description}</p>
        <h1 className="mt-6 text-[22px] font-semibold leading-snug">{CUSTOM_ROOM_QUESTION}</h1>
        <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); if (!clarification.trim()) return; const resolved = [addedContext, clarification.trim()].filter(Boolean).join("\n").slice(0, 300); void request("other", "initial", 0, 0, resolved); }}>
          <label htmlFor="room-clarification" className="text-sm text-muted-foreground">Tell Nudge what’s happening…</label>
          <textarea id="room-clarification" value={clarification} onChange={(e) => setClarification(e.target.value)} rows={2} maxLength={200} className="w-full resize-y rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:border-primary" />
          <PrimaryButton type="submit" disabled={!clarification.trim() || loading}>Show me one next step</PrimaryButton>
        </form>
        <GhostButton onClick={() => chooseSituations()} aria-label="Change situation" className="mt-3 min-h-11 w-auto border-0 bg-transparent px-0 text-sm text-primary">Change</GhostButton>
      </section>}

      {view === "feedback" && <section className="mt-8 animate-rise">
        <h1 className="font-display text-3xl">What happened?</h1>
        <div className="mt-6 space-y-3">{ROOM_FEEDBACK.map((f) => <GhostButton key={f.id} onClick={() => feedback(f.id)} className={`text-left ${guided && f.id === "worked" ? "border-primary/50 bg-primary/5" : ""}`}>{f.label}</GhostButton>)}</div>
        <GhostButton className="mt-4 border-0 bg-transparent text-muted-foreground" onClick={() => setView("nudge")}>Back to this nudge</GhostButton>
      </section>}
      {view === "worked" && <section className="mt-10 animate-rise">
        <h1 className="font-display text-3xl">Stay with it.</h1>
        <p className="mt-4 text-base leading-relaxed">Stay with the conversation. You don’t need to think about meeting someone else yet.</p>
        {guided && <>
          <div className="mt-5 border-l-2 border-primary bg-primary/5 px-4 py-3"><p className="text-sm leading-relaxed">Maya ended up talking with Lena about AI reliability and her project. They connected on LinkedIn.</p></div>
          <p className="mt-4 text-sm leading-relaxed">Before she forgets the details, save what mattered.</p>
          <p className="mt-5 text-xs text-muted-foreground">Demo next · See how Nudge helps after the conversation</p>
          <PrimaryButton onClick={openCapture} className="mt-2">Record a conversation</PrimaryButton>
        </>}
        <div className={guided ? "mt-6 space-y-2 border-t border-border pt-4" : "mt-7 space-y-3"}><GhostButton className={guided ? "border-0 bg-transparent text-sm text-muted-foreground" : ""} onClick={() => void request("stalled")}>I don’t know what to say next</GhostButton><GhostButton className={guided ? "border-0 bg-transparent text-sm text-muted-foreground" : ""} onClick={() => void request("leave")}>I want to wrap up naturally</GhostButton><GhostButton className={guided ? "border-0 bg-transparent text-sm text-muted-foreground" : ""} onClick={() => void request("touch")}>I want to stay in touch</GhostButton>{guided ? <GhostButton className="border-0 bg-transparent text-sm text-muted-foreground" onClick={() => setView("done")}>I’m good for now</GhostButton> : <PrimaryButton onClick={() => setView("done")}>I’m good for now</PrimaryButton>}</div>
        {!guided && <GhostButton onClick={openCapture} className="mt-4 min-h-11 border-0 bg-transparent text-sm text-primary">Record a conversation</GhostButton>}
      </section>}
      {view === "awkward" && <section className="mt-10 animate-rise"><h1 className="font-display text-3xl">Take it from here.</h1><p className="mt-4 text-base leading-relaxed">That’s enough for this attempt. Would a smaller step or a different approach feel better?</p><div className="mt-7 space-y-3">{level < 2 ? <GhostButton onClick={() => void request(situation, "smaller", smallerLevel(level), strategy)}>Make it smaller</GhostButton> : <p className="text-sm text-muted-foreground">This is the smallest step for now.</p>}<GhostButton onClick={() => void request(situation, "alternative", 0, strategy + 1)}>Try another way</GhostButton><GhostButton className="border-0 bg-transparent text-muted-foreground" onClick={() => setView("break")}>Take a break</GhostButton></div></section>}
      {view === "unreceptive" && <section className="mt-10 animate-rise"><h1 className="font-display text-3xl">Give it some space.</h1><p className="mt-4 text-base leading-relaxed">You don’t need to rescue the interaction. Step away and wait for another natural opening.</p><div className="mt-7 space-y-3"><GhostButton onClick={() => chooseSituations()}>Choose a new situation</GhostButton><GhostButton onClick={() => void request(situation, "alternative", 0, strategy + 1)}>Try another way</GhostButton><GhostButton className="border-0 bg-transparent text-muted-foreground" onClick={() => setView("break")}>Take a break</GhostButton></div></section>}
      {view === "break" && <section className="mt-10 animate-rise">
        <h1 className="font-display text-3xl">{BREAK_TITLE}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{BREAK_MESSAGE}</p>
        <PrimaryButton className="mt-8" onClick={() => chooseSituations()}>Give me another nudge</PrimaryButton>
      </section>}
      {view === "safety" && <section className="mt-10">
        <h1 className="font-display text-3xl">Your safety comes first</h1>
        <p className="mt-4 whitespace-pre-wrap break-words text-sm text-muted-foreground">{safetyText}</p>
        <p role="status" className="mt-4 text-base leading-relaxed">{SAFETY_MESSAGE}</p>
        <GhostButton className="mt-8" onClick={() => chooseSituations()}>Back to situations</GhostButton>
      </section>}
      {view === "done" && <section className="mt-10 animate-rise">
        <h1 className="font-display text-3xl">Be here for now.</h1>
        <p className="mt-4 text-base text-muted-foreground">Leave Nudge aside. Come back when your conversation wraps up or if you want another next step.</p>
        <div className="mt-8 space-y-3">
          <PrimaryButton onClick={openCapture}>Record a conversation</PrimaryButton>
          <GhostButton onClick={() => chooseSituations()}>Give me another nudge</GhostButton>
        </div>
      </section>}
      {view === "capture" && <ConversationCaptureScreen eventId={id} onBack={() => chooseSituations()} initial={guided ? { name: "Lena", note: DEMO_STORY.note, connectionStatus: "LinkedIn" } : undefined} onContinue={guided ? () => { actions.updateEvent(DEMO_EVENT_ID, { demoReview: undefined }); void nav({ to: "/demo/after" }); } : undefined} />}
      {isDemo && !guided && view !== "safety" && view !== "capture" && <Link to="/demo/after" className="mt-8 block border-t border-border pt-5 text-center text-sm font-semibold text-primary">Fast-forward: after the event →</Link>}
    </main>
    <BottomNav />
  </div>;
}
