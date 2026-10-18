import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, Pencil, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { aimForIntention, EVENT_GOALS, fallbackPrep, resolveEventGoal } from "@/lib/nudge/content";
import { DEMO_STORY } from "@/lib/nudge/demo";
import { usePrepTailoring } from "@/lib/nudge/prep-tailoring";
import { Card, CardLabel, GhostButton, OptionButton, PrepLine, PrimaryButton, ProfileLink, Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/prep/$id")({
  head: () => ({
    meta: [
      { title: "Your quick prep — Nudge" },
      { name: "description", content: "Prepare quickly with your chosen aim, an opener and a manageable first move." },
      { property: "og:title", content: "Your quick prep — Nudge" },
      { property: "og:description", content: "Prepare quickly with your chosen aim, an opener and a manageable first move." },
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
  const [changingAim, setChangingAim] = useState(false);
  const [editingIntro, setEditingIntro] = useState(false);
  const [introDraft, setIntroDraft] = useState("");
  const tailoring = usePrepTailoring(id);
  const e = events.find((x) => x.id === id);
  useEffect(() => { if (hydrated && e) actions.setActive(e.id); }, [hydrated, e?.id]);
  if (!hydrated) return <Shell><span /></Shell>;
  if (!e) return <Shell><p>Event not found.</p><Link to="/" className="mt-4 text-primary">Back to events</Link></Shell>;
  const prep = e.prep ?? fallbackPrep(profile, e.type, e);
  const anchor = prep.anchors[alt % prep.anchors.length] ?? "";
  const opener = prep.openers[0] ?? "";
  const questions = prep.keepGoing.slice(0, 2);
  const deeper = prep.deeper;
  const goHere = () => { actions.setActive(e.id); void nav({ to: "/room/$id", params: { id: e.id } }); };

  const header = <>
    <header className="flex items-center justify-between gap-3"><h1 className="font-display text-3xl leading-tight">Your quick prep</h1><ProfileLink /></header>
    <p className="mt-1 text-sm text-muted-foreground">{e.name} · About a minute</p>
    {!isDemo && <p role="status" className="mt-1 min-h-5 text-xs text-muted-foreground">{tailoring ? "Tailoring this to your event…" : ""}</p>}
    <p className="mt-3 text-sm italic text-muted-foreground">Take it one conversation at a time.</p>
  </>;

  if (isDemo) return <Shell nav={false}>
    <p className="mb-3 text-xs text-muted-foreground">{e.demoReflectionApproved ? "Fixed sample preparation · Maya’s approved reflection" : "Fixed sample preparation · Maya"}</p>
    {header}
    <div className="mt-6 space-y-5">
      <section><CardLabel>Tonight’s aim</CardLabel><p className="text-[17px] font-medium leading-snug">{DEMO_STORY.goal}</p></section>
      <section><CardLabel>How to start</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.startTip}</p><p className="mb-1 mt-3 text-xs text-muted-foreground">If you need an opener:</p><PrepLine text={DEMO_STORY.opener} /></section>
      <section><CardLabel>If they ask about you</CardLabel><PrepLine text={DEMO_STORY.intro} /></section>
      {prep.knowBefore && prep.knowBefore.length > 0 && <section><CardLabel>Know before you go</CardLabel><ul className="list-disc space-y-1 pl-5 text-[15px] leading-snug">{prep.knowBefore.slice(0, 3).map((f) => <li key={f}>{f}</li>)}</ul></section>}
      <section><CardLabel>Two questions to have ready</CardLabel><div className="space-y-3">{questions.map((q, i) => <div key={q}><p className="mb-1 text-xs text-muted-foreground">{i === 1 && prep.secondIsSpeaker ? "If you speak to a speaker" : "For someone you meet"}</p><PrepLine text={q} /></div>)}</div></section>
      <section><CardLabel>Your first move</CardLabel><p className="text-[15px] leading-relaxed">{e.demoReflectionApproved ? DEMO_STORY.nextTime : DEMO_STORY.firstMove}</p>{!e.demoReflectionApproved && <><p className="mb-1 mt-3 text-xs text-muted-foreground">If you need words:</p><PrepLine quiet text={DEMO_STORY.firstMoveWords} /></>}</section>
    </div>
    {deeper && <div className="mt-6 border-t border-border pt-5">
      {deeperOpen ? <div className="space-y-5">
        <section><CardLabel>Your relevant angle</CardLabel><p className="text-[15px] leading-relaxed">{deeper.angle}</p></section>
        <section><CardLabel>What to listen for</CardLabel><p className="text-[15px] leading-relaxed">{deeper.listenFor}</p></section>
        <section><CardLabel>Who to look for</CardLabel><p className="text-[15px] leading-relaxed">{deeper.whoToLookFor}</p></section>
        {deeper.speakerQuestions && deeper.speakerQuestions.length > 0 && <section><CardLabel>Deeper speaker prep</CardLabel><div className="space-y-2">{deeper.speakerQuestions.map((q) => <PrepLine key={q} quiet text={q} />)}</div>{deeper.speakerListen && <p className="mt-2 text-[15px] leading-relaxed">Listen for: {deeper.speakerListen}</p>}</section>}
        <section><CardLabel>Exit line</CardLabel><PrepLine quiet text={deeper.exitLine} /></section>
        <section><CardLabel>When to connect</CardLabel><p className="text-[15px] leading-relaxed">{deeper.whenToConnect}</p></section>
        <section><CardLabel>Success for tonight</CardLabel><p className="text-[15px] leading-relaxed">{deeper.success}</p></section>
      </div> :
      <div className="text-center"><p className="text-sm text-muted-foreground">Have 3 more minutes?</p><GhostButton onClick={() => setDeeperOpen(true)} className="mt-1 inline-flex w-auto items-center gap-2 border-0 py-2 text-sm font-semibold text-primary"><Sparkles className="h-4 w-4" /> Go deeper</GhostButton></div>}
    </div>}
    <p className="mt-7 text-center text-xs text-muted-foreground">At the event?</p>
    <PrimaryButton className="mt-2" onClick={goHere}>Help me with my next move</PrimaryButton>
    <GhostButton className="mt-2 flex items-center justify-center gap-2 border-0 text-muted-foreground" onClick={() => { if (actions.updateEvent(e.id, { prep })) setSaved(true); }}>{saved ? <><Check className="h-4 w-4 text-primary" /> Saved</> : "Save prep"}</GhostButton>
    <GhostButton className="mt-2 border-0 text-muted-foreground" onClick={() => void nav({ to: "/demo" })}>Back to Maya’s event</GhostButton>
  </Shell>;

  const linkBtn = "inline-flex items-center gap-1.5 py-2 text-sm font-medium text-primary";
  const pickAim = (choice: string) => {
    const eventGoal = resolveEventGoal(choice, profile?.goal);
    actions.editPrep(e.id, { goalTonight: aimForIntention(eventGoal, profile?.industry) }, { eventGoal });
    setChangingAim(false);
  };
  const saveIntro = () => {
    const text = introDraft.trim();
    if (text) actions.editPrep(e.id, { anchors: [text, ...prep.anchors.filter((a) => a !== text)] });
    setAlt(0);
    setEditingIntro(false);
  };

  return (
    <Shell>
      {header}

      <div className="mt-6 space-y-3">
        <Card className="border-primary/30 bg-primary/5">
          <div className="flex items-start justify-between gap-3">
            <CardLabel>Tonight’s aim</CardLabel>
            <button onClick={() => setChangingAim(!changingAim)} className="-mt-1 text-sm font-medium text-primary">{changingAim ? "Cancel" : "Change"}</button>
          </div>
          {changingAim ? <div className="space-y-2">
            <p className="text-sm text-muted-foreground">What would make this event feel worthwhile?</p>
            {EVENT_GOALS.map((g) => <OptionButton key={g} onClick={() => pickAim(g)}>{g}</OptionButton>)}
          </div> : <p className="text-[17px] font-medium leading-snug">{prep.goalTonight ?? aimForIntention(e.eventGoal, profile?.industry)}</p>}
        </Card>
        <Card className="[animation-delay:60ms]">
          <CardLabel>How to start</CardLabel>
          <p className="text-[15px] leading-relaxed">{prep.startTip ?? "Start with the shared context — the session, the venue, what's happening around you — rather than introducing yourself straight away."}</p>
          <p className="mb-1 mt-3 text-xs text-muted-foreground">If you need an opener:</p>
          <PrepLine text={opener} />
        </Card>
        <Card className="[animation-delay:120ms]">
          <CardLabel>If they ask about you</CardLabel>
          {editingIntro ? <>
            <textarea aria-label="Your answer" value={introDraft} maxLength={240} onChange={(x) => setIntroDraft(x.target.value)} rows={3} className="w-full rounded-2xl border border-input bg-background px-4 py-3 text-[15px] leading-snug outline-none focus:border-primary" />
            <div className="mt-2 flex gap-4"><button className={linkBtn} disabled={!introDraft.trim()} onClick={saveIntro}>Save</button><button className="py-2 text-sm text-muted-foreground" onClick={() => setEditingIntro(false)}>Cancel</button></div>
          </> : <>
            <PrepLine key={alt} text={anchor} />
            <div className="mt-1 flex items-center gap-5">
              <button className={linkBtn} onClick={() => { setIntroDraft(anchor); setEditingIntro(true); }}><Pencil className="h-3.5 w-3.5" /> Edit</button>
              {prep.anchors.length > 1 && <button className={linkBtn} onClick={() => setAlt(alt + 1)}><RefreshCw className="h-3.5 w-3.5" /> See alternative</button>}
            </div>
          </>}
        </Card>
        {prep.knowBefore && prep.knowBefore.length > 0 && <Card className="[animation-delay:180ms] py-4">
          <CardLabel>Know before you go</CardLabel>
          <ul className="list-disc space-y-1 pl-5 text-[15px] leading-snug">{prep.knowBefore.slice(0, 3).map((fact) => <li key={fact}>{fact}</li>)}</ul>
        </Card>}
        <Card className="[animation-delay:240ms]">
          <CardLabel>Two questions to have ready</CardLabel>
          <div className="space-y-3">{questions.map((q, i) => <div key={q}>
            <p className="mb-1 text-xs text-muted-foreground">{i === 1 && prep.secondIsSpeaker ? "If you speak to a speaker" : "For someone you meet"}</p>
            <PrepLine text={q} />
          </div>)}</div>
        </Card>
        <Card className="[animation-delay:300ms] py-4">
          <CardLabel>Your first move</CardLabel>
          <p className="text-[15px] leading-relaxed">{prep.firstMove ?? "Look for a small group with space for another person. Listen for a moment, then join when there's a natural pause."}</p>
          {prep.firstMoveWords && <><p className="mb-1 mt-3 text-xs text-muted-foreground">If you need words:</p><PrepLine quiet text={prep.firstMoveWords} /></>}
        </Card>
      </div>

      {deeper && <div className="mt-6 border-t border-border pt-5">
        {deeperOpen ? <div className="space-y-5">
          <section><CardLabel>Your relevant angle</CardLabel><p className="text-[15px] leading-relaxed">{deeper.angle}</p></section>
          <section><CardLabel>What to listen for</CardLabel><p className="text-[15px] leading-relaxed">{deeper.listenFor}</p></section>
          <section><CardLabel>Who to look for</CardLabel><p className="text-[15px] leading-relaxed">{deeper.whoToLookFor}</p></section>
          {prep.secondIsSpeaker && ((deeper.speakerQuestions?.length ?? 0) > 0 || deeper.speakerListen) && <section><CardLabel>Deeper speaker prep</CardLabel>
            <div className="space-y-2">{deeper.speakerQuestions?.slice(0, 2).map((q) => <PrepLine key={q} quiet text={q} />)}</div>
            {deeper.speakerListen && <p className="mt-2 text-[15px] leading-relaxed">Listen for: {deeper.speakerListen}</p>}
          </section>}
          <section><CardLabel>Exit line</CardLabel><PrepLine quiet text={deeper.exitLine} /></section>
          <section><CardLabel>When to connect</CardLabel><p className="text-[15px] leading-relaxed">{deeper.whenToConnect}</p></section>
          <section><CardLabel>Success for tonight</CardLabel><p className="text-[15px] leading-relaxed">{deeper.success}</p></section>
        </div> : <div className="text-center">
          <p className="text-sm text-muted-foreground">Have 3 more minutes?</p>
          <GhostButton onClick={() => setDeeperOpen(true)} className="mt-1 inline-flex w-auto items-center gap-2 border-0 py-2 text-sm font-semibold text-primary"><Sparkles className="h-4 w-4" /> Go deeper</GhostButton>
        </div>}
      </div>}
      <div className="mt-6 space-y-2.5">
        <p className="text-center text-xs text-muted-foreground">At the event?</p>
        <PrimaryButton onClick={goHere}>Help me with my next move</PrimaryButton>
        <GhostButton onClick={() => { if (actions.updateEvent(e.id, { prep })) setSaved(true); }} className="flex items-center justify-center gap-2 border-0 bg-transparent text-muted-foreground">
          {saved ? <><Check className="h-4 w-4 text-primary" /> Saved</> : "Save prep"}
        </GhostButton>
      </div>
    </Shell>
  );
}
