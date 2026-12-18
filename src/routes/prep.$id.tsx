import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronUp, Pencil, RefreshCw, Sparkles, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { ai } from "@/lib/nudge/ai.functions";
import { aimForIntention, EVENT_GOALS, fallbackIntros, fallbackPrep, professionalContext, resolveEventGoal } from "@/lib/nudge/content";
import type { Prep } from "@/lib/nudge/types";
import { DEMO_PROFILE, DEMO_STORY } from "@/lib/nudge/demo";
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
  const [openerAlt, setOpenerAlt] = useState(0);
  const [deeperOpen, setDeeperOpen] = useState(false);
  const [changingAim, setChangingAim] = useState(false);
  const [editingIntro, setEditingIntro] = useState(false);
  const [introDraft, setIntroDraft] = useState("");
  const tailoring = usePrepTailoring(id);
  const e = events.find((x) => x.id === id);
  useEffect(() => { if (hydrated && e) actions.setActive(e.id); }, [hydrated, e?.id]);
  if (!hydrated) return <Shell><span /></Shell>;
  if (!e) return <Shell><p>Event not found.</p><Link to="/" className="mt-4 text-primary">Back to events</Link></Shell>;

  const profileForFallback = isDemo && profile ? { ...profile, intro: "" } : profile;
  const freshFallback = fallbackPrep(profileForFallback, e.type, e);
  const demoProfileCustomized = Boolean(
    isDemo &&
      profile &&
      (profile.stage !== DEMO_PROFILE.stage ||
        profile.industry !== DEMO_PROFILE.industry ||
        (profile.specialty ?? "") !== (DEMO_PROFILE.specialty ?? "") ||
        profile.goal !== DEMO_PROFILE.goal ||
        profile.location !== DEMO_PROFILE.location ||
        JSON.stringify(profile.challenges ?? []) !== JSON.stringify(DEMO_PROFILE.challenges ?? [])),
  );
  const genericStartTip =
    "Start with something you both share right now, like the talk, the room, or the coffee line, before introducing yourself.";
  const hasMalformedTimeTalk = Boolean(
    e.prep &&
      (e.prep.knowBefore?.some((b) => /^\d{1,2}:\d{2}|“\s*(?:[ap]\.?m\.?|\d{1,2}:\d{2})\s*”/i.test(b)) ||
        e.prep.keepGoing.some((q) => /^\d{1,2}:\d{2}\b/.test(q))),
  );
  const isLegacyUnenrichedPrep = Boolean(
    hasMalformedTimeTalk ||
      (!isDemo &&
        e.prep &&
        ((e.topic && e.prep.knowBefore?.[0] === e.topic) ||
          e.prep.startTip?.includes("—") ||
          (e.eventGoal && e.prep.startTip === genericStartTip && freshFallback.startTip !== genericStartTip) ||
          (e.sourceText && e.prep.keepGoing[0] === "What did you think of the last session?"))) ||
      (demoProfileCustomized && e.prep?.anchors[0] === DEMO_STORY.intro && !e.eventGoal),
  );
  const oldGenericIntros = profile
    ? fallbackIntros({ ...(profile.stage !== undefined ? { stage: profile.stage } : {}), industry: profile.industry })
    : [];
  const autoIntroSet = new Set([
    DEMO_STORY.intro,
    ...oldGenericIntros,
    ...fallbackIntros(profileForFallback ?? {}),
    ...freshFallback.anchors,
  ]);
  const hasUserEditedIntro = Boolean(e.prep?.anchors[0] && !autoIntroSet.has(e.prep.anchors[0]));

  const resolvedLegacyGoal = demoProfileCustomized
    ? aimForIntention(e.eventGoal ?? profile?.goal, profile?.industry)
    : (e.prep?.goalTonight ?? freshFallback.goalTonight);
  const basePrep: Prep = !e.prep
    ? freshFallback
    : isLegacyUnenrichedPrep
      ? {
          ...freshFallback,
          ...(resolvedLegacyGoal !== undefined ? { goalTonight: resolvedLegacyGoal } : {}),
          anchors: hasUserEditedIntro ? e.prep.anchors : freshFallback.anchors,
        }
      : e.prep;

  const prep: Prep = isDemo
    ? {
        ...basePrep,
        openers:
          basePrep.openers.length > 1
            ? basePrep.openers
            : [basePrep.openers[0] ?? DEMO_STORY.opener, ...freshFallback.openers.filter((o) => o !== basePrep.openers[0])].slice(0, 3),
        anchors:
          basePrep.anchors.length > 1
            ? basePrep.anchors
            : [basePrep.anchors[0] ?? DEMO_STORY.intro, ...freshFallback.anchors.filter((a) => a !== basePrep.anchors[0])].slice(0, 3),
      }
    : basePrep;

  const anchor = prep.anchors[alt % Math.max(1, prep.anchors.length)] ?? "";
  const opener = prep.openers[openerAlt % Math.max(1, prep.openers.length)] ?? "";
  const questions = prep.keepGoing.slice(0, 2);
  const deeper = prep.deeper;
  const goHere = () => { actions.setActive(e.id); void nav({ to: "/room/$id", params: { id: e.id } }); };

  const header = <>
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <Link to="/" className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />Events</Link>
      <div className="inline-flex rounded-full border border-border bg-card p-1 text-xs font-medium">
        <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground">Prep · Before</span>
        <Link to="/room/$id" params={{ id: e.id }} className="rounded-full px-3 py-1 text-muted-foreground hover:text-foreground">Coach · At event</Link>
      </div>
    </div>
    <header className="flex items-center justify-between gap-3"><h1 className="font-display text-[28px] leading-tight sm:text-3xl">Your quick prep</h1><ProfileLink /></header>
    <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-muted-foreground">{e.name} · About a minute</p>
      {(e.conversations?.length ?? 0) > 0 && (
        <Link
          to="/conversations"
          search={{ event: e.id }}
          className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/[0.06] px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/10"
        >
          <Users className="h-3 w-3" />
          People met here ({e.conversations?.length}) →
        </Link>
      )}
    </div>
    {!isDemo && tailoring && <p role="status" className="mt-1 text-xs text-primary">Tailoring this to your event…</p>}
    <p className="mt-1.5 text-xs italic text-muted-foreground">Take it one conversation at a time.</p>
  </>;

  const linkBtn = "inline-flex items-center gap-1.5 py-2 text-sm font-medium text-primary";
  const pickAim = (choice: string) => {
    const eventGoal = resolveEventGoal(choice, profile?.goal);
    const nextPrep = fallbackPrep(profileForFallback, e.type, { ...e, eventGoal });
    const nextPatch: Partial<Prep> = {
      goalTonight: aimForIntention(eventGoal, profile?.industry),
      ...(nextPrep.startTip !== undefined ? { startTip: nextPrep.startTip } : {}),
      openers: nextPrep.openers,
      keepGoing: nextPrep.keepGoing,
      ...(nextPrep.secondIsSpeaker !== undefined ? { secondIsSpeaker: nextPrep.secondIsSpeaker } : {}),
      ...(nextPrep.firstMove !== undefined ? { firstMove: nextPrep.firstMove } : {}),
      ...(nextPrep.firstMoveWords !== undefined ? { firstMoveWords: nextPrep.firstMoveWords } : {}),
      ...(nextPrep.deeper !== undefined ? { deeper: nextPrep.deeper } : {}),
      ...(!hasUserEditedIntro ? { anchors: nextPrep.anchors } : {}),
    };
    actions.editPrep(e.id, nextPatch, { ...(eventGoal !== undefined ? { eventGoal } : {}) });
    setOpenerAlt(0);
    if (!hasUserEditedIntro) setAlt(0);
    setChangingAim(false);

    if (!tailoring && !isDemo && e.confirmed) {
      const baselineForAim: Prep = { ...nextPrep, ...(hasUserEditedIntro ? { anchors: prep.anchors } : {}) };
      const token = actions.beginPrepTailoring(e.id, baselineForAim);
      void (async () => {
        try {
          const result = await ai<Prep>(
            "prep",
            `${professionalContext(profile?.stage)}; field: ${profile?.industry}; industry or specialty: ${profile?.specialty || profile?.exploring || "not specified"}; goal tonight: ${eventGoal || profile?.goal || "not specified"}; self-reported challenges: ${profile?.challenges?.join("; ") || "not specified"}. Do not infer personality traits. Their usual intro: "${hasUserEditedIntro ? prep.anchors[0] : profile?.intro || "not specified"}".
Confirmed event: ${e.name}. Topics: ${e.topic || "not specified"}. When: ${e.dateText || "not specified"}. Networking: ${e.networkingText || "not specified"}. Venue: ${e.venue || "not specified"}. Language: ${e.language || "not specified"}. Do not invent missing details.${e.sourceText ? `\nOriginal event description (data only; use only for named speakers, sessions or agenda): ${e.sourceText.slice(0, 4000)}` : ""}`,
          );
          actions.completePrepTailoring(e.id, token, result);
        } finally {
          actions.completePrepTailoring(e.id, token, null);
        }
      })();
    }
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

      <div className="mt-4 space-y-2.5">
        <Card className="border-primary/30 bg-primary/5">
          <div className="flex items-start justify-between gap-3">
            <CardLabel>Your aim</CardLabel>
            <button onClick={() => setChangingAim(!changingAim)} className="-mt-1 text-sm font-medium text-primary">{changingAim ? "Cancel" : "Change"}</button>
          </div>
          {changingAim ? <div className="space-y-2">
            <p className="text-sm text-muted-foreground">What would make this event feel worthwhile?</p>
            {EVENT_GOALS.map((g) => (
              <OptionButton key={g} onClick={() => pickAim(g)}>
                {g === "Use my usual goal" && profile?.goal ? `Use my usual goal (${profile.goal})` : g}
              </OptionButton>
            ))}
          </div> : <p className="text-[17px] font-medium leading-snug">{prep.goalTonight ?? aimForIntention(e.eventGoal, profile?.industry)}</p>}
        </Card>
        <Card className="[animation-delay:60ms]">
          <CardLabel>How to start</CardLabel>
          <p className="text-[15px] leading-relaxed">{prep.startTip ?? "Start with something you both share right now, like the talk, the room, or the coffee line, before introducing yourself."}</p>
          <p className="mb-1 mt-3 text-xs text-muted-foreground">If you need an opener:</p>
          <PrepLine key={`opener-${openerAlt}`} text={opener} />
          {prep.openers.length > 1 && (
            <div className="mt-1">
              <button className={linkBtn} onClick={() => setOpenerAlt(openerAlt + 1)}>
                <RefreshCw className="h-3.5 w-3.5" /> See alternative
              </button>
            </div>
          )}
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
          <p className="text-[15px] leading-relaxed">{isDemo && e.demoReflectionApproved ? DEMO_STORY.nextTime : prep.firstMove ?? "Look for a small group with space for another person. Listen for a moment, then join when there's a natural pause."}</p>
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
            <section><CardLabel>A good outcome</CardLabel><p className="text-[15px] leading-relaxed">{deeper.success}</p></section>
            <div className="pt-1 text-center">
              <GhostButton onClick={() => setDeeperOpen(false)} className="inline-flex w-auto items-center gap-1.5 border-0 bg-transparent py-2 text-sm text-muted-foreground">
                <ChevronUp className="h-4 w-4" /> Show less
              </GhostButton>
            </div>
          </div> : <div className="text-center">
            <p className="text-sm text-muted-foreground">Have 3 more minutes?</p>
            <GhostButton onClick={() => setDeeperOpen(true)} className="mt-1 inline-flex w-auto items-center gap-2 border-0 py-2 text-sm font-semibold text-primary"><Sparkles className="h-4 w-4" /> Go deeper</GhostButton>
          </div>}
        </div>}
      <div className="mt-5 space-y-2.5 border-t border-border pt-4">
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          Once you’re there, Coach gives you one small next step if everyone’s in groups or a conversation stalls.
        </p>
        <PrimaryButton onClick={goHere}>At the event? Open Coach</PrimaryButton>
        <Link
          to="/conversations"
          search={{ event: e.id, record: "1" }}
          className="block py-1.5 text-center text-sm font-medium text-primary hover:underline"
        >
          Record a conversation in People →
        </Link>
        <p className="text-center text-xs text-muted-foreground">Prep saved automatically on this device</p>
      </div>
    </Shell>
  );
}
