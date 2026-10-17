import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, MessageCircle, RefreshCw } from "lucide-react";
import { useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { fallbackPrep, NUDGES, shortTarget } from "@/lib/nudge/content";
import { DEMO_STORY } from "@/lib/nudge/demo";
import { Card, CardLabel, CopyButton, GhostButton, PrimaryButton, Shell } from "@/components/nudge/ui";

function PrepLine({ text, quiet }: { text: string; quiet?: boolean }) {
  return (
    <div className={`flex items-start gap-1 rounded-2xl px-4 py-3 ${quiet ? "bg-muted/60" : "bg-muted"}`}>
      <p className="flex-1 pt-2 text-[15px] leading-snug">“{text}”</p>
      <CopyButton text={text} />
    </div>
  );
}

export const Route = createFileRoute("/prep/$id")({
  head: () => ({
    meta: [
      { title: "30-second prep — Nudge" },
      { name: "description", content: "Your anchor line, openers and a graceful exit, ready in 30 seconds." },
      { property: "og:title", content: "30-second prep — Nudge" },
      { property: "og:description", content: "Your anchor line, openers and a graceful exit, ready in 30 seconds." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrepPage,
});

function PrepPage() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const { events, profile, hydrated, isDemo } = useNudge();
  const [alt, setAlt] = useState(0);
  const [saved, setSaved] = useState(false);
  const e = events.find((x) => x.id === id);
  if (!hydrated) return <Shell><span /></Shell>;
  if (!e) return <Shell><p>Event not found.</p><Link to="/" className="mt-4 text-primary">Back to events</Link></Shell>;
  const prep = e.prep ?? fallbackPrep(profile, e.type);
  const anchor = prep.anchors[alt % prep.anchors.length] ?? "";

  if (isDemo) return <Shell nav={false}>
    <p className="text-xs text-muted-foreground">{e.demoReflectionApproved ? "Fixed sample preparation · Maya’s approved reflection" : "Fixed sample preparation · Maya"}</p>
    <h1 className="mt-3 font-display text-3xl">30-second prep</h1>
    <p className="mt-2 text-sm text-muted-foreground">{e.name}</p>
    <div className="mt-6 space-y-5">
      <section><CardLabel>Your one goal</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.goal}</p></section>
      <section><CardLabel>How to start</CardLabel><Phrase text={DEMO_STORY.opener} /></section>
      <section><CardLabel>If they ask “What do you do?”</CardLabel><Phrase text={DEMO_STORY.intro} /></section>
      <section><CardLabel>Two easy questions</CardLabel><div className="space-y-2">{prep.keepGoing.slice(0, 2).map(q => <Phrase key={q} text={q} />)}</div></section>
      <section><CardLabel>Your first move</CardLabel><p className="text-[15px] leading-relaxed">{e.demoReflectionApproved ? DEMO_STORY.nextTime : DEMO_STORY.firstMove}</p></section>
    </div>
    <PrimaryButton className="mt-7" onClick={() => { actions.setActive(e.id); void nav({ to: "/room/$id", params: { id: e.id } }); }}>I’m here — give me a nudge</PrimaryButton>
    <GhostButton className="mt-2 border-0 text-muted-foreground" onClick={() => void nav({ to: "/demo" })}>Back to Maya’s event</GhostButton>
  </Shell>;

  return (
    <Shell>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">30-second prep · {e.type}</p>
      <h1 className="mt-1 font-display text-3xl leading-tight">{e.name}</h1>
      {isDemo && <>
        <p className="mt-2 text-xs text-muted-foreground">Fictional event · Fixed sample preparation</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{e.dateText}<br />{e.venue}<br />{e.format} · {e.language}</p>
      </>}
      <p className="mt-2 inline-flex self-start rounded-full bg-muted px-3 py-1 text-xs">Target: {shortTarget(e.target)}</p>

      <div className="mt-6 space-y-3">
        <Card>
          <CardLabel>Answer to “What do you do?”</CardLabel>
          <p key={alt} className="animate-rise font-display text-xl leading-snug">“{anchor}”</p>
          <div className="mt-3 flex items-center justify-between">
            <GhostButton onClick={() => setAlt(alt + 1)} className="inline-flex w-auto items-center gap-1.5 border-0 bg-transparent px-0 py-2 text-sm font-medium text-primary"><RefreshCw className="h-3.5 w-3.5" /> See alternative</GhostButton>
            <div className="flex"><SpeakButton text={anchor} /><CopyButton text={anchor} /></div>
          </div>
        </Card>
        <Card className="[animation-delay:60ms]">
          <CardLabel>How to start</CardLabel>
          <div className="space-y-2">{prep.openers.slice(0, 3).map((o) => <Phrase key={o} text={o} />)}</div>
        </Card>
        <Card className="[animation-delay:120ms]">
          <CardLabel>{e.isSample ? "Two event-specific questions" : "Keep it going"}</CardLabel>
          <div className="space-y-2">{prep.keepGoing.slice(0, 2).map((o) => <Phrase key={o} text={o} />)}</div>
        </Card>
        <Card>
          <CardLabel>First move</CardLabel>
          <p className="text-[15px] leading-relaxed">{NUDGES["arrived"]?.[0]?.action}</p>
          <Link to="/room/$id" params={{ id: e.id }} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary">I'm here — give me a nudge <ArrowRight className="h-4 w-4" /></Link>
        </Card>
        <Card className="[animation-delay:180ms]">
          <CardLabel>Graceful exit</CardLabel>
          <div className="flex items-start gap-1">
            <p className="flex-1 pt-2 text-[15px] leading-snug">“{prep.exit}”</p>
            <SpeakButton text={prep.exit} /><CopyButton text={prep.exit} />
          </div>
        </Card>
        <div className="animate-rise rounded-3xl bg-primary/10 p-5 [animation-delay:240ms]">
          <CardLabel>Reality check</CardLabel>
          <p className="text-[15px] leading-relaxed">{prep.reality}</p>
        </div>
        <Link to="/say" className="flex items-center justify-between rounded-3xl border border-border bg-card p-5">
          <span className="flex items-center gap-3"><MessageCircle className="h-5 w-5 text-primary" /><span><span className="block font-medium">Say it naturally</span><span className="text-sm text-muted-foreground">Polite phrases you can listen to</span></span></span>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </Link>
      </div>

      <div className="mt-6 space-y-2.5">
        <PrimaryButton onClick={() => { actions.setActive(e.id); nav({ to: "/room/$id", params: { id: e.id } }); }} className="flex items-center justify-center gap-2">
          I'm at the event now <ArrowRight className="h-4 w-4" />
        </PrimaryButton>
        <GhostButton onClick={() => { actions.updateEvent(e.id, { prep }); setSaved(true); }} className="flex items-center justify-center gap-2">
          {saved ? <><Check className="h-4 w-4 text-primary" /> Saved</> : "Save prep"}
        </GhostButton>
      </div>
    </Shell>
  );
}
