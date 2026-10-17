import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, RefreshCw, Sparkles } from "lucide-react";
import { useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { fallbackPrep } from "@/lib/nudge/content";
import { DEMO_STORY } from "@/lib/nudge/demo";
import { Card, CardLabel, CopyButton, GhostButton, PrepLine, PrimaryButton, Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/prep/$id")({
  head: () => ({
    meta: [
      { title: "Your quick prep — Nudge" },
      { name: "description", content: "Your goal, an opener and a first move, ready in about a minute." },
      { property: "og:title", content: "Your quick prep — Nudge" },
      { property: "og:description", content: "Your goal, an opener and a first move, ready in about a minute." },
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
  const [deeperOpen, setDeeperOpen] = useState(false);
  const e = events.find((x) => x.id === id);
  if (!hydrated) return <Shell><span /></Shell>;
  if (!e) return <Shell><p>Event not found.</p><Link to="/" className="mt-4 text-primary">Back to events</Link></Shell>;
  const prep = e.prep ?? fallbackPrep(profile, e.type, e);
  const anchor = prep.anchors[alt % prep.anchors.length] ?? "";
  const opener = prep.openers[0] ?? "";
  const questions = prep.keepGoing.slice(0, 2);
  const deeper = prep.deeper;

  if (isDemo) return <Shell nav={false}>
    <p className="text-xs text-muted-foreground">{e.demoReflectionApproved ? "Fixed sample preparation · Maya’s approved reflection" : "Fixed sample preparation · Maya"}</p>
    <h1 className="mt-3 font-display text-3xl">Your quick prep</h1>
    <p className="mt-2 text-sm text-muted-foreground">{e.name}</p>
    <div className="mt-6 space-y-5">
      <section><CardLabel>Your goal tonight</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.goal}</p></section>
      <section><CardLabel>How to start</CardLabel><PrepLine text={DEMO_STORY.opener} /></section>
      <section><CardLabel>If they ask “What do you do?”</CardLabel><PrepLine text={DEMO_STORY.intro} /></section>
      <section><CardLabel>Two questions worth asking</CardLabel><div className="space-y-2">{questions.map(q => <PrepLine key={q} text={q} />)}</div></section>
      <section><CardLabel>Your first move</CardLabel><p className="text-[15px] leading-relaxed">{e.demoReflectionApproved ? DEMO_STORY.nextTime : DEMO_STORY.firstMove}</p></section>
    </div>
    <PrimaryButton className="mt-7" onClick={() => { actions.setActive(e.id); void nav({ to: "/room/$id", params: { id: e.id } }); }}>I’m here — give me a nudge</PrimaryButton>
    <GhostButton className="mt-2 border-0 text-muted-foreground" onClick={() => void nav({ to: "/demo" })}>Back to Maya’s event</GhostButton>
  </Shell>;

  return (
    <Shell>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your quick prep · About a minute</p>
      <h1 className="mt-1 font-display text-3xl leading-tight">{e.name}</h1>

      <div className="mt-6 space-y-3">
        <Card>
          <CardLabel>Your goal tonight</CardLabel>
          <p className="text-[15px] leading-relaxed">{prep.goalTonight ?? "Have one genuine conversation and learn one thing you didn't know before."}</p>
        </Card>
        <Card className="[animation-delay:60ms]">
          <CardLabel>How to start</CardLabel>
          <PrepLine text={opener} />
        </Card>
        <Card className="[animation-delay:120ms]">
          <CardLabel>If they ask “What do you do?”</CardLabel>
          <p key={alt} className="animate-rise text-[15px] leading-snug">“{anchor}”</p>
          <div className="mt-3 flex items-center justify-between">
            <GhostButton onClick={() => setAlt(alt + 1)} className="inline-flex w-auto items-center gap-1.5 border-0 bg-transparent px-0 py-2 text-sm font-medium text-primary"><RefreshCw className="h-3.5 w-3.5" /> See alternative</GhostButton>
            <CopyButton text={anchor} />
          </div>
        </Card>
        {prep.knowBefore && prep.knowBefore.length > 0 && <Card className="[animation-delay:180ms]">
          <CardLabel>Know before you go</CardLabel>
          <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-snug">{prep.knowBefore.slice(0, 3).map((fact) => <li key={fact}>{fact}</li>)}</ul>
        </Card>}
        <Card className="[animation-delay:240ms]">
          <CardLabel>Two questions worth asking</CardLabel>
          <div className="space-y-2">{questions.map((o) => <PrepLine key={o} text={o} />)}</div>
        </Card>
        <Card className="[animation-delay:300ms]">
          <CardLabel>Your first move</CardLabel>
          <p className="text-[15px] leading-relaxed">{prep.firstMove ?? "After the first talk or session, say something to one person nearby before groups form."}</p>
        </Card>
      </div>

      {deeper && (deeperOpen ? (
        <Card className="mt-4 space-y-5">
          <section><CardLabel>Your relevant angle</CardLabel><p className="text-[15px] leading-relaxed">{deeper.angle}</p></section>
          <section><CardLabel>What to listen for</CardLabel><p className="text-[15px] leading-relaxed">{deeper.listenFor}</p></section>
          <section><CardLabel>Who to look for</CardLabel><p className="text-[15px] leading-relaxed">{deeper.whoToLookFor}</p></section>
          <section><CardLabel>Exit line</CardLabel><PrepLine quiet text={deeper.exitLine} /></section>
          <section><CardLabel>When to connect</CardLabel><p className="text-[15px] leading-relaxed">{deeper.whenToConnect}</p></section>
          <section><CardLabel>Success for tonight</CardLabel><p className="text-[15px] leading-relaxed">{deeper.success}</p></section>
        </Card>
      ) : (
        <GhostButton onClick={() => setDeeperOpen(true)} className="mt-4 flex items-center justify-center gap-2 border-0 bg-transparent text-sm text-muted-foreground">
          <Sparkles className="h-4 w-4" /> Have 3 more minutes? Go deeper
        </GhostButton>
      ))}

      <div className="mt-6 space-y-2.5">
        <PrimaryButton onClick={() => { actions.setActive(e.id); nav({ to: "/room/$id", params: { id: e.id } }); }} className="flex items-center justify-center gap-2">
          I'm here — give me a nudge <ArrowRight className="h-4 w-4" />
        </PrimaryButton>
        <GhostButton onClick={() => { actions.updateEvent(e.id, { prep }); setSaved(true); }} className="flex items-center justify-center gap-2">
          {saved ? <><Check className="h-4 w-4 text-primary" /> Saved</> : "Save prep"}
        </GhostButton>
      </div>
    </Shell>
  );
}
