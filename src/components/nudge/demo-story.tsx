import { Link, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useRef, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { DEMO_EVENT, DEMO_EVENT_ID, DEMO_STORY } from "@/lib/nudge/demo";
import { CardLabel, CopyButton, GhostButton, PrimaryButton } from "./ui";

const linkClass = "mt-5 block text-center text-sm font-medium text-primary";
export function DemoEntry() {
  return <>
    <p className="text-xs text-muted-foreground">Demo · Fictional sample data</p>
    <h1 className="mt-3 font-display text-3xl">Meet Maya. See Nudge in action.</h1>
    <p className="mt-2 text-[15px] leading-snug">Maya is building her professional network in Warsaw.</p>
    <p className="mt-3 text-sm leading-relaxed">Nudge is an AI companion for the moments around a networking event when you’re not sure what to do next.</p>
    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">The hard part is often a small moment: walking in alone, seeing everyone already in groups, running out of things to say, or forgetting a useful conversation afterward.</p>
    <div className="mt-4 space-y-3">{[["Before", "Get quick, event-specific preparation."], ["During", "Tell Nudge what’s happening and get one manageable next move. If it still feels like too much, make the step smaller or try another approach."], ["After", "Remember what mattered and follow up naturally."]].map(([label, text]) => <section key={label} className="grid grid-cols-[4rem_minmax(0,1fr)] items-baseline gap-3"><p className="text-xs font-semibold uppercase text-primary">{label}</p><p className="min-w-0 text-sm leading-relaxed">{text}</p></section>)}</div>
    <Link to="/onboarding" className="mt-5 block rounded-2xl bg-primary px-6 py-4 text-center font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">Start as Maya</Link>
    <p className="mt-2 text-center text-xs text-muted-foreground">About 3 minutes · No sign-up</p>
  </>;
}
export function DemoEvent() {
  return <>
    <p className="text-xs text-muted-foreground">Demo · Sample event</p>
    <h1 className="mt-4 font-display text-3xl">Maya’s event</h1>
    <h2 className="mt-5 font-display text-2xl">{DEMO_EVENT.name}</h2>
    <p className="mt-3 text-[15px]">{DEMO_EVENT.dateText}</p>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{DEMO_EVENT.venue}</p>
    <p className="mt-2 text-sm text-muted-foreground">Language · {DEMO_EVENT.language}</p>
    <p className="mt-3 text-sm text-primary">AI Product · Reliability · Responsible AI</p>
    <p className="mt-5 text-sm text-muted-foreground">Follow Maya from getting ready to remembering a useful conversation.</p>
    <Link to="/prep/$id" params={{ id: DEMO_EVENT_ID }} className="mt-7 block rounded-2xl bg-primary px-6 py-4 text-center font-semibold text-primary-foreground">See Maya’s quick prep</Link>
    <p className="mt-2 text-center text-xs text-muted-foreground">Sample event already added</p>
  </>;
}
export function DemoDuring() {
  return <>
    <p className="text-xs font-semibold text-primary">2 of 3 · DURING</p>
    <h1 className="mt-5 font-display text-3xl">At the event</h1>
    <p className="mt-4 text-[17px] leading-relaxed">Maya has arrived. Most people already seem to be talking in groups.</p>
    <Link to="/room/$id" params={{ id: DEMO_EVENT_ID }} className="mt-7 block rounded-2xl bg-primary px-6 py-4 text-center font-semibold text-primary-foreground">Choose what’s happening</Link>
  </>;
}
const fields = [{ key: "discussed", label: "You talked about" }, { key: "interest", label: "Lena mentioned" }, { key: "commitment", label: "Your commitment" }, { key: "nextStep", label: "Possible next step" }] as const;
export function DemoAfter() {
  const nav = useNavigate();
  const { events } = useNudge();
  const event = events.find(e => e.id === DEMO_EVENT_ID);
  const capture = event?.conversations?.at(-1);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(event?.demoReview ?? { discussed: DEMO_STORY.discussed, interest: DEMO_STORY.interest, commitment: DEMO_STORY.commitment, nextStep: DEMO_STORY.nextStep });
  const changedNote = capture && capture.note !== DEMO_STORY.note;
  return <>
    <p className="text-xs font-semibold text-primary">3 of 3 · AFTER</p>
    <h1 className="mt-4 font-display text-3xl">What Nudge picked up</h1>
    <p className="mt-2 text-xs text-muted-foreground">Fixed sample interpretation · Demo only</p>
    {changedNote && <p className="mt-3 text-sm text-muted-foreground">You edited the note. This sample interpretation has not been regenerated; edit it to match.</p>}
    {capture && <p className="mt-4 border-l-2 border-primary/30 pl-3 text-sm leading-relaxed text-muted-foreground">“{capture.note}”</p>}
    <div className="mt-6 space-y-5">{fields.map(({key, label}) => <section key={key} className={key === "commitment" ? "border-y border-primary/30 py-4" : ""}>
      <CardLabel>{label}</CardLabel>
      {editing ? <textarea aria-label={label} value={review[key]} onChange={e => setReview({...review, [key]: e.target.value})} maxLength={500} rows={2} className="w-full rounded-xl border border-input bg-card p-3 text-[15px]" /> : <p className={`text-[15px] leading-relaxed ${key === "commitment" ? "font-semibold" : ""}`}>{review[key]}</p>}
    </section>)}</div>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <PrimaryButton className="mt-7" disabled={fields.some(f => !review[f.key].trim())} onClick={() => { if (actions.updateEvent(DEMO_EVENT_ID, { demoReview: review })) void nav({ to: "/demo/decision" }); else setError("Couldn’t save on this device. Please try again."); }}>Looks right</PrimaryButton>
    <GhostButton className="mt-2" onClick={() => setEditing(!editing)}>{editing ? "Done editing" : "Edit"}</GhostButton>
  </>;
}
export function DemoDecision() {
  const nav = useNavigate();
  const { demoJourney } = useNudge();
  const [error, setError] = useState("");
  const choose = (followUp: "yes" | "later" | "no") => {
    if (actions.updateDemoJourney({ followUp })) void nav({ to: followUp === "yes" ? "/demo/follow-up" : "/demo/end" });
    else setError("Couldn’t save your choice. Please try again.");
  };
  return <>
    <p className="text-xs font-semibold text-primary">3 of 3 · AFTER</p>
    <h1 className="mt-5 font-display text-3xl">Keep this going?</h1>
    <div className="mt-6 space-y-3">
      <GhostButton onClick={() => choose("yes")} className={demoJourney?.mode === "guided" ? "border-primary/50 bg-primary/5" : ""}>Yes, I’d like to follow up</GhostButton>
      <GhostButton onClick={() => choose("later")}>Maybe later</GhostButton>
      <GhostButton onClick={() => choose("no")}>No follow-up needed</GhostButton>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </>;
}
export function DemoFollowUp() {
  const { events } = useNudge();
  const event = events.find(e => e.id === DEMO_EVENT_ID);
  const draft = event?.demoFollowUp ?? DEMO_STORY.draft;
  const input = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState("");
  const customised = !!event?.demoReview && fields.some(f => event.demoReview?.[f.key] !== DEMO_STORY[f.key]);
  return <>
    <p className="text-xs font-semibold text-primary">3 of 3 · AFTER</p>
    <h1 className="mt-4 font-display text-3xl">Follow up with Lena</h1>
    <p className="mt-2 text-xs text-muted-foreground">Sample follow-up · Editable · Demo only</p>
    {customised && <p className="mt-3 text-sm text-muted-foreground">This fixed draft uses the original sample note. Review it against your edits.</p>}
    <label htmlFor="demo-follow-up" className="mt-6 block text-sm font-semibold text-primary">Draft — review before sending</label>
    <textarea ref={input} id="demo-follow-up" value={draft} onChange={e => { if (!actions.updateEvent(DEMO_EVENT_ID, { demoFollowUp: e.target.value })) setError("Couldn’t save the draft on this device."); else setError(""); }} rows={7} maxLength={2000} className="mt-3 w-full resize-y rounded-xl border border-border bg-card p-4 text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/30" />
    <div className="mt-2 flex items-center justify-between"><GhostButton className="w-auto border-0 bg-transparent px-0 text-sm text-primary" onClick={() => input.current?.focus()}>Edit</GhostButton><CopyButton text={draft} /></div>
    <p className="mt-2 text-xs text-muted-foreground">Nothing is sent automatically.</p>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <Link to="/demo/next-time" className={linkClass}>See what Nudge keeps for next time</Link>
    <Link to="/demo/end" className="mt-6 block rounded-2xl bg-primary px-6 py-4 text-center font-semibold text-primary-foreground">Finish demo</Link>
  </>;
}
export function DemoNextTime() {
  const { events } = useNudge();
  const approved = events.find(e => e.id === DEMO_EVENT_ID)?.demoReflectionApproved;
  const [error, setError] = useState("");
  return <>
    <p className="text-xs text-muted-foreground">Sample reflection · Demo</p>
    <h1 className="mt-4 font-display text-3xl">For next time</h1>
    <section className="mt-6"><CardLabel>What worked</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.worked}</p></section>
    <section className="mt-6"><CardLabel>Try next time</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.nextTime}</p></section>
    <PrimaryButton className="mt-7" onClick={() => { if (!actions.updateEvent(DEMO_EVENT_ID, { demoReflectionApproved: true })) setError("Couldn’t save on this device."); }}>{approved ? <><Check className="mr-2 inline h-4 w-4" />Saved for Maya’s next event</> : "Keep this for next time"}</PrimaryButton>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <Link to="/demo/follow-up" className={linkClass}>Back to the follow-up</Link>
    <Link to="/demo/end" className={linkClass}>Finish demo</Link>
  </>;
}
export function DemoEnd() {
  const nav = useNavigate();
  const [error, setError] = useState("");
  return <>
    <h1 className="mt-3 font-display text-3xl">That’s Nudge.</h1>
    <div className="mt-7 space-y-6">{[["Before", "Walk in knowing what matters."], ["During", "Get one manageable next move when you’re stuck."], ["After", "Remember what mattered and follow up naturally."]].map(([label, text]) => <section key={label}><CardLabel>{label}</CardLabel><p className="text-[17px] leading-relaxed">{text}</p></section>)}</div>
    <PrimaryButton className="mt-8" onClick={() => { if (actions.updateDemoJourney({ mode: "explore" })) void nav({ to: "/" }); else setError("Couldn’t save on this device. Please try again."); }}>Explore Nudge</PrimaryButton>
    <GhostButton className="mt-3" onClick={() => { actions.startDemo(); void nav({ to: "/demo" }); }}>Restart demo</GhostButton>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <p className="mt-4 text-center text-xs text-muted-foreground">Everything you saw used fictional sample data.</p>
  </>;
}
