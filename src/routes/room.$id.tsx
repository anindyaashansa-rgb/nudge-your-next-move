import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Loader2, MessageCircle, X } from "lucide-react";
import { useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { NUDGES, SITUATIONS, professionalContext, shortTarget, smallerNudge } from "@/lib/nudge/content";
import { ai } from "@/lib/nudge/ai.functions";
import type { NudgeCard } from "@/lib/nudge/types";
import { DEMO_GROUP_NUDGES, DEMO_SMALLER_GROUP } from "@/lib/nudge/demo";
import { CardLabel, DemoBanner, GhostButton, PrimaryButton, SpeakButton } from "@/components/nudge/ui";

export const Route = createFileRoute("/room/$id")({
  head: () => ({
    meta: [
      { title: "In the room — Nudge" },
      { name: "description", content: "Tap what's happening and get one clear next step." },
      { property: "og:title", content: "In the room — Nudge" },
      { property: "og:description", content: "Tap what's happening and get one clear next step." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Room,
});

function Room() {
  const { id } = Route.useParams();
  const { events, profile, hydrated, isDemo } = useNudge();
  const e = events.find((x) => x.id === id);
  const [sit, setSit] = useState<string | null>(null);
  const [cards, setCards] = useState<NudgeCard[]>([]);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [cheer, setCheer] = useState(false);
  const [small, setSmall] = useState(false);

  if (!hydrated) return <div className="dark min-h-screen bg-background" />;
  if (!e) return <div className="dark min-h-screen bg-background p-6 text-foreground">Event not found. <Link to="/" className="text-primary">Back</Link></div>;

  const open = (s: string) => {
    setSit(s);
    setCards(isDemo && s === "arrived" ? DEMO_GROUP_NUDGES : NUDGES[s] ?? []);
    setIdx(0);
    setCheer(false);
    setSmall(false);
  };

  const another = async () => {
    if (!sit) return;
    setSmall(false);
    if (idx + 1 < cards.length) return setIdx(idx + 1);
    if (isDemo) return setIdx(0);
    setLoading(true);
    const label = SITUATIONS.find((s) => s.id === sit)?.label;
    const r = await ai<NudgeCard>(
      "nudge",
      `Situation: ${label}. Event: ${e.name} (${e.type}). ${professionalContext(profile?.stage)}; field ${profile?.industry}.\nAlready shown: ${cards.map((c) => c.words).join(" | ")}`,
    );
    setLoading(false);
    if (r?.words) {
      setCards([...cards, r]);
      setIdx(cards.length);
    } else setIdx(0);
  };

  const did = () => {
    actions.updateEvent(e.id, { steps: e.steps + 1 });
    if (isDemo) { setCheer(true); setSit(null); return; }
    setCheer(true);
    setTimeout(() => { setCheer(false); setSit(null); }, 2200);
  };

  const card = small ? (isDemo && sit === "arrived" ? DEMO_SMALLER_GROUP : smallerNudge(sit ?? "arrived")) : cards[idx] ?? NUDGES[sit ?? "arrived"]?.[0];
  if (!card) return null;

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-8 pt-5">
        <DemoBanner />
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{e.name}</p>
            <p className="text-xs text-muted-foreground">Target: {shortTarget(e.target)}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs text-primary"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />Active event</span>
            <Link to="/prep/$id" params={{ id: e.id }} aria-label="Leave room mode" className="rounded-full p-2 text-muted-foreground"><X className="h-5 w-5" /></Link>
          </div>
        </header>

        <p className="mt-3 text-xs text-muted-foreground">{e.steps === 0 ? "No pressure. One small step at a time." : `${e.steps} step${e.steps > 1 ? "s" : ""} taken tonight`}</p>
        {isDemo && <p className="mt-2 text-xs text-muted-foreground">Fictional event · Fixed sample nudges</p>}

        {cheer && !isDemo ? (
          <div className="animate-rise flex flex-1 flex-col items-center justify-center text-center">
            <p className="font-display text-3xl">Nice work.</p>
            <p className="mt-2 text-lg text-muted-foreground">That took courage.</p>
            <p className="mt-6 rounded-full bg-primary/15 px-4 py-1.5 text-sm text-primary">{e.steps} step{e.steps > 1 ? "s" : ""} taken tonight</p>
          </div>
        ) : !sit ? (
          <div className="animate-rise mt-8 flex-1">
            <h1 className="font-display text-3xl">What's happening right now?</h1>
            {isDemo && cheer && <p role="status" className="mt-3 text-sm text-primary">Noted for Maya. One small step is enough.</p>}
            <div className="mt-6 space-y-2.5">
              {SITUATIONS.map((s) => (
                <GhostButton key={s.id} onClick={() => open(s.id)} className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-[15px] leading-snug ${isDemo && s.id === "arrived" ? "border-primary bg-primary/10" : ""}`}>
                  <span>{isDemo && s.id === "arrived" ? "Everyone seems to be in groups" : s.label}{isDemo && s.id === "arrived" && <span className="mt-1 block text-xs text-primary">Try this scenario</span>}</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </GhostButton>
              ))}
            </div>
            <Link to="/say" className="mt-6 inline-flex items-center gap-2 text-sm text-primary"><MessageCircle className="h-4 w-4" /> Say it naturally</Link>
          </div>
        ) : (
          <div className="mt-6 flex flex-1 flex-col">
            <GhostButton onClick={() => setSit(null)} className="-ml-1 inline-flex w-auto items-center gap-1 self-start border-0 bg-transparent px-0 py-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Back to situations</GhostButton>
            <p className="mt-3 text-sm text-muted-foreground">{SITUATIONS.find((s) => s.id === sit)?.label}</p>
            <div key={idx} className="animate-rise mt-4 space-y-5 rounded-3xl border border-border bg-card p-6">
              <div><CardLabel>{isDemo ? "Next step" : "Do this now"}</CardLabel><p className="text-lg leading-snug">{card.action}</p></div>
              {(card.words || isDemo) && <div>
                <CardLabel>{isDemo ? "Try saying" : "Say"}</CardLabel>
                <div className="flex items-start gap-1 rounded-2xl bg-muted p-4">
                  <p className="flex-1 pt-1.5 font-display text-xl leading-snug">{card.words ? `“${card.words}”` : "No words needed right now."}</p>
                  {card.words && <SpeakButton text={card.words} />}
                </div>
              </div>}
              <div><CardLabel>{isDemo ? "For now" : "Why it works"}</CardLabel><p className="text-sm leading-relaxed text-muted-foreground">{isDemo && sit !== "arrived" ? (small || sit === "break" ? "Give yourself a moment. No conversation needed." : "Try one small interaction, with no pressure to stay.") : card.why}</p></div>
            </div>
            <div className="flex-1" />
            <div className="mt-6 space-y-2.5">
              <PrimaryButton onClick={did}>{isDemo ? "I tried this" : "I did it!"}</PrimaryButton>
              <GhostButton onClick={another} disabled={loading} className="flex w-full items-center justify-center gap-2 bg-transparent">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />} {isDemo ? "Another option" : "Give me another option"}
              </GhostButton>
              <GhostButton onClick={() => setSmall(true)} className="bg-transparent">Smaller step</GhostButton>
              <GhostButton onClick={() => { setSit(null); setSmall(false); }} className="border-0 bg-transparent text-muted-foreground">That's not what I meant</GhostButton>
              {sit !== "break" && <GhostButton onClick={() => open("break")} className="border-0 bg-transparent text-muted-foreground">Take a break</GhostButton>}
              {sit === "break" && <GhostButton onClick={() => setSit(null)} className="bg-transparent">I'm ready to return</GhostButton>}
            </div>
          </div>
        )}
        {isDemo && <Link to="/demo/after" className="mt-7 block border-t border-border pt-5 text-center text-sm font-semibold text-primary">Fast-forward: after the event →</Link>}
      </div>
    </div>
  );
}
