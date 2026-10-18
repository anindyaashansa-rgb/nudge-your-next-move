import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { actions, useNudge } from "@/lib/nudge/store";
import { DEMO_EVENT, DEMO_EVENT_ID, DEMO_STORY } from "@/lib/nudge/demo";
import { CardLabel, CopyButton, GhostButton, PrimaryButton } from "./ui";

export function DemoEntry() {
  const nav = useNavigate();
  return <>
    <p className="text-xs text-muted-foreground">Fictional persona · Sample event</p>
    <h1 className="mt-4 font-display text-3xl">Meet Maya</h1>
    <p className="mt-2 text-lg leading-snug">Product professional building her network in Warsaw</p>
    <div className="mt-4 flex flex-wrap gap-2">{["In transition", "Product", "Exploring AI & Data"].map(label => <span key={label} className="rounded-full bg-primary/10 px-3 py-1.5 text-xs text-primary">{label}</span>)}</div>
    <section className="mt-8 border-t border-border pt-6">
      <CardLabel>Tonight</CardLabel>
      <h2 className="font-display text-2xl">{DEMO_EVENT.name}</h2>
      <p className="mt-3 text-[15px]">{DEMO_EVENT.dateText}</p>
      <p className="mt-2 text-sm text-muted-foreground">{DEMO_EVENT.venue} · {DEMO_EVENT.language}</p>
      <p className="mt-2 text-xs text-muted-foreground">Fictional sample event</p>
    </section>
    <PrimaryButton className="mt-8" onClick={() => { actions.setActive(DEMO_EVENT_ID); void nav({ to: "/prep/$id", params: { id: DEMO_EVENT_ID } }); }}>See my quick prep</PrimaryButton>
  </>;
}

export function DemoAfter() {
  const nav = useNavigate();
  return <>
    <GhostButton className="mb-4 w-auto self-start border-0 px-0 text-muted-foreground" onClick={() => void nav({ to: "/room/$id", params: { id: DEMO_EVENT_ID } })}><ArrowLeft className="mr-2 inline h-4 w-4" />Back to the event</GhostButton>
    <p className="text-xs text-muted-foreground">Fixed sample note · Demo only · Illustrative After output</p>
    <p className="mt-2 text-xs text-muted-foreground">{DEMO_EVENT.name} · {DEMO_EVENT.dateText}</p>
    <h1 className="mt-3 font-display text-3xl">A conversation to remember</h1>
    <p className="mt-5 border-l-2 border-primary pl-4 text-[15px] leading-relaxed">“{DEMO_STORY.note}”</p>
    <div className="mt-6 space-y-5">{[["You discussed", DEMO_STORY.discussed], ["Lena said", DEMO_STORY.interest], ["Your commitment", DEMO_STORY.commitment], ["Possible next step", DEMO_STORY.nextStep]].map(([label, value]) => <section key={label}><CardLabel>{label}</CardLabel><p className="text-[15px] leading-relaxed">{value}</p></section>)}</div>
    <PrimaryButton className="mt-8" onClick={() => void nav({ to: "/demo/follow-up" })}>Review a follow-up <ArrowRight className="ml-2 inline h-4 w-4" /></PrimaryButton>
  </>;
}

export function DemoFollowUp() {
  const nav = useNavigate();
  const { events } = useNudge();
  const event = events.find(e => e.id === DEMO_EVENT_ID);
  const draft = event?.demoFollowUp ?? DEMO_STORY.draft;
  return <>
    <GhostButton className="mb-4 w-auto self-start border-0 px-0 text-muted-foreground" onClick={() => void nav({ to: "/demo/after" })}><ArrowLeft className="mr-2 inline h-4 w-4" />Back to Lena’s note</GhostButton>
    <p className="text-xs text-muted-foreground">Sample follow-up · Editable · Demo only</p>
    <h1 className="mt-3 font-display text-3xl">Follow up with Lena</h1>
    <label htmlFor="demo-follow-up" className="mt-6 block text-sm font-semibold text-primary">Draft — review before sending</label>
    <textarea id="demo-follow-up" value={draft} onChange={e => actions.updateEvent(DEMO_EVENT_ID, { demoFollowUp: e.target.value })} rows={8} maxLength={2000} className="mt-3 w-full resize-y rounded-2xl border border-border bg-card p-4 text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/30" />
    <div className="mt-2 flex items-center justify-between"><p className="text-xs text-muted-foreground">Nothing is sent. No promise was recorded.</p><CopyButton text={draft} /></div>
    <GhostButton className="mt-3 border-0 text-sm text-muted-foreground" onClick={() => actions.updateEvent(DEMO_EVENT_ID, { demoFollowUp: DEMO_STORY.draft })}>Restore sample draft</GhostButton>
    <PrimaryButton className="mt-6" onClick={() => void nav({ to: "/demo/next-time" })}>For next time <ArrowRight className="ml-2 inline h-4 w-4" /></PrimaryButton>
  </>;
}

export function DemoNextTime() {
  const nav = useNavigate();
  const { events } = useNudge();
  const approved = events.find(e => e.id === DEMO_EVENT_ID)?.demoReflectionApproved;
  return <>
    <GhostButton className="mb-4 w-auto self-start border-0 px-0 text-muted-foreground" onClick={() => void nav({ to: "/demo/follow-up" })}><ArrowLeft className="mr-2 inline h-4 w-4" />Back to the draft</GhostButton>
    <p className="text-xs text-muted-foreground">Sample reflection · Demo only · Illustrative After output</p>
    <h1 className="mt-3 font-display text-3xl">For next time</h1>
    <p className="mt-5 text-[15px] leading-relaxed">{DEMO_STORY.reflection}</p>
    <section className="mt-6 border-t border-border pt-5"><CardLabel>What worked</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.worked}</p></section>
    <section className="mt-6"><CardLabel>Try next time</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.nextTime}</p></section>
    <PrimaryButton className="mt-8" onClick={() => actions.updateEvent(DEMO_EVENT_ID, { demoReflectionApproved: !approved })}>{approved ? <><Check className="mr-2 inline h-4 w-4" />Saved for Maya’s next event</> : "Keep this for next time"}</PrimaryButton>
    {approved && <p role="status" className="mt-3 text-sm text-muted-foreground">Maya’s approved reflection · Demo only</p>}
    {approved && <GhostButton className="mt-3 border-primary/40 bg-primary/5" onClick={() => void nav({ to: "/prep/$id", params: { id: DEMO_EVENT_ID } })}>See Maya’s next prep</GhostButton>}
    <GhostButton className="mt-3" onClick={() => { actions.startDemo(); void nav({ to: "/demo" }); }}>Restart demo</GhostButton>
    <GhostButton className="mt-2 border-0 text-muted-foreground" onClick={() => { actions.exitDemo(); void nav({ to: "/onboarding" }); }}>Get started with my own profile</GhostButton>
  </>;
}