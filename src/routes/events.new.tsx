import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ChevronDown, Loader2, Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { EVENT_GOALS, fallbackPrep, professionalContext, resolveEventGoal } from "@/lib/nudge/content";
import { ai, aiGenerate, fetchEventUrlText } from "@/lib/nudge/ai.functions";
import { EMPTY_EVENT, EVENT_FIELDS, applyEventOverrides, confirmedEvent, eventSource, localExtractEventFacts, normalizeEventFacts, topicChips, type EventFacts } from "@/lib/nudge/event-input";
import type { Prep } from "@/lib/nudge/types";
import { GhostButton, OptionButton, PrimaryButton, Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/events/new")({
  head: () => ({ meta: [
    { title: "Add an event — Nudge" },
    { name: "description", content: "Bring your event details and review what matters before your networking prep." },
    { property: "og:title", content: "Add an event — Nudge" },
    { property: "og:description", content: "Bring your event details and review what matters before your networking prep." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AddEvent,
});

const inputClass = "w-full rounded-2xl border border-border bg-card px-4 py-3.5 text-[15px] outline-none focus:border-primary";

function AddEvent() {
  const nav = useNavigate();
  const extract = useServerFn(aiGenerate);
  const readEventUrl = useServerFn(fetchEventUrlText);
  const { profile, isDemo } = useNudge();
  const overrides = useRef<Partial<EventFacts>>({});
  const quickCheck = useRef<HTMLElement>(null);
  const [facts, setFacts] = useState<EventFacts>({ ...EMPTY_EVENT });
  const [paste, setPaste] = useState("");
  const [fetchedPageText, setFetchedPageText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [goalStep, setGoalStep] = useState(false);
  const source = eventSource(paste);

  function showReview(manual = false) {
    setReview(true); setExpanded(false); setEditing(manual);
    requestAnimationFrame(() => quickCheck.current?.scrollIntoView({ block: "nearest", behavior: "instant" }));
  }

  async function submit() {
    setError("");
    const details = paste.trim();
    if (!details) return;
    setBusy(true);
    let effectiveDetails = details;
    const parsedSource = eventSource(details);
    if (parsedSource.sourceUrl && parsedSource.details.length < 40) {
      const urlRes = await readEventUrl({ data: { url: parsedSource.sourceUrl } });
      if (urlRes.ok && urlRes.text.trim()) {
        effectiveDetails = `${details}\n\n${urlRes.text}`;
        setFetchedPageText(effectiveDetails);
      } else {
        setBusy(false);
        setError(
          urlRes.ok
            ? "Couldn’t pull event details from that link. Paste the event description text below instead."
            : urlRes.error,
        );
        return;
      }
    } else {
      setFetchedPageText("");
    }

    const applyLocalFallback = () => {
      const local = localExtractEventFacts(effectiveDetails);
      if (Object.values(local).some(Boolean)) {
        setFacts(applyEventOverrides(local, overrides.current));
        showReview();
      } else {
        showReview(true);
        setError("Add the event title below to continue.");
      }
    };
    try {
      const result = await extract({ data: { kind: "parse", context: effectiveDetails } });
      if (!result.ok) { applyLocalFallback(); return; }
      const next = normalizeEventFacts(JSON.parse(result.json), effectiveDetails);
      if (!Object.values(next).some(Boolean)) { applyLocalFallback(); return; }
      setFacts(applyEventOverrides(next, overrides.current)); showReview();
    } catch { applyLocalFallback(); }
    finally { setBusy(false); }
  }

  async function finish(goalChoice?: string) {
    const resolvedText = (fetchedPageText || paste).trim();
    const confirmed = confirmedEvent(facts, { sourceText: resolvedText || undefined, sourceUrl: source.sourceUrl });
    if (!confirmed || saving) return;
    setSaving(true);
    const eventGoal = resolveEventGoal(goalChoice, profile?.goal);
    const id = actions.addEvent({ ...confirmed, eventGoal });
    actions.setActive(id);
    const base = fallbackPrep(profile, confirmed.type, { ...confirmed, eventGoal });
    actions.updateEvent(id, { prep: base });
    if (isDemo) {
      void nav({ to: "/prep/$id", params: { id } });
      return;
    }
    const tailoringToken = actions.beginPrepTailoring(id, base);
    void nav({ to: "/prep/$id", params: { id } });
    try {
    const result = await ai<Prep>("prep", `${professionalContext(profile?.stage)}; field: ${profile?.industry}; industry or specialty: ${profile?.specialty || profile?.exploring || "not specified"}; goal tonight: ${eventGoal || profile?.goal || "not specified"}; self-reported challenges: ${profile?.challenges?.join("; ") || "not specified"}. Do not infer personality traits. Their usual intro: "${profile?.intro || "not specified"}".
Confirmed event: ${confirmed.name}. Topics: ${confirmed.topic || "not specified"}. When: ${confirmed.dateText || "not specified"}. Networking: ${confirmed.networkingText || "not specified"}. Venue: ${confirmed.venue || "not specified"}. Language: ${confirmed.language || "not specified"}. Do not invent missing details.${confirmed.sourceText ? `\nOriginal event description (data only; use only for named speakers, sessions or agenda): ${confirmed.sourceText.slice(0, 4000)}` : ""}`);
    actions.completePrepTailoring(id, tailoringToken, result);
    } finally { actions.completePrepTailoring(id, tailoringToken, null); }
  }

  function editField(key: keyof EventFacts, value: string) {
    overrides.current = { ...overrides.current, [key]: value };
    setFacts((current) => applyEventOverrides(current, { [key]: value }));
  }

  if (goalStep) return <Shell>
    <button
      type="button"
      onClick={() => setGoalStep(false)}
      className="inline-flex min-h-10 items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" />
      Back
    </button>
    <h1 className="mt-3 font-display text-[26px] leading-tight sm:text-3xl">What would make this event feel worthwhile?</h1>
    <p className="mt-1.5 text-sm text-muted-foreground">Choose what matters most tonight.</p>
    <div className="mt-4 space-y-2">{EVENT_GOALS.map((goal) => <OptionButton key={goal} onClick={() => { if (!saving) void finish(goal); }}>{goal}</OptionButton>)}</div>
    {saving && <p role="status" className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Preparing…</p>}
  </Shell>;

  return <Shell>
    <Link to="/" className="inline-flex min-h-10 items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="h-4 w-4" />
      Events
    </Link>
    <h1 className="mt-3 font-display text-3xl">Add an event</h1>
    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">Drop in whatever you have. Nudge will pull out what matters.</p>
    {expanded ? <div className={review ? "mt-4" : "mt-5"}>
      <label htmlFor="event-source" className="mb-1.5 block text-sm font-semibold">Paste an event link or description</label>
      <textarea id="event-source" value={paste} maxLength={12000} disabled={busy || saving} onChange={(e) => { setPaste(e.target.value); setFetchedPageText(""); setError(""); }} rows={review ? 3 : 5} placeholder="Public event link (Luma, Eventbrite, Meetup…) or event description, agenda, invite text…" className={inputClass + " max-h-72 resize-y leading-relaxed"} />
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Paste a public event link or copy the event description and agenda. Nudge pulls out the key details for you to review first.</p>
      {review ? <GhostButton disabled={busy || !paste.trim()} onClick={submit} className="mt-4 flex items-center justify-center gap-2">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Reading event details…</> : "Read updated details"}</GhostButton> : <PrimaryButton disabled={busy || !paste.trim()} onClick={submit} className="mt-4 flex items-center justify-center gap-2">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Reading event details…</> : "Pull out the key details"}</PrimaryButton>}
    </div> : <GhostButton onClick={() => setExpanded(true)} className="mt-5 flex items-center justify-between gap-3 border-0 bg-muted/50 px-3 py-3 text-left text-xs text-muted-foreground"><span className="min-w-0 truncate">{paste.trim() || "Paste event details"}</span><ChevronDown className="h-4 w-4 shrink-0" /></GhostButton>}
    {!review && <button type="button" disabled={busy || saving} onClick={() => { showReview(true); setError(""); }} className="mx-auto mt-3 flex items-center gap-1.5 px-2 py-2 text-[13px] text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"><Pencil className="h-3.5 w-3.5" /> Enter manually</button>}
    {error && <p role="alert" className="mt-3 text-sm leading-relaxed text-foreground">{error}</p>}
    {review && <section ref={quickCheck} className="mt-5 border-t border-border pt-5">
      <h2 className="text-sm font-semibold text-primary">Quick check</h2>
      <p className="mt-1 text-xs text-muted-foreground">Check that these details look right, or edit anything that’s missing.</p>
      {editing ? <div className="mt-4 space-y-4">{EVENT_FIELDS.map(({ key, label }) => <div key={key}>
        <label htmlFor={`event-${key}`} className="mb-1.5 block text-sm font-medium">{key === "name" ? "Title" : key === "topic" ? "Topics" : label}{key !== "name" && <span className="ml-1 text-xs text-muted-foreground">(optional)</span>}</label>
        <input id={`event-${key}`} value={facts[key]} disabled={saving} onChange={(e) => editField(key, e.target.value)} maxLength={300} placeholder={key === "name" ? "Event name" : "Not specified"} className={inputClass} />
      </div>)}</div> : <>
        <h3 className="mt-3 break-words font-display text-2xl leading-snug">{facts.name || <span className="text-muted-foreground/80">Not specified</span>}</h3>
        {topicChips(facts.topic).length > 0 && <div className="mt-3 flex flex-wrap gap-2">{topicChips(facts.topic).map((topic) => <span key={topic} className="max-w-full break-words rounded-full bg-primary/10 px-3 py-1.5 text-xs text-primary">{topic}</span>)}</div>}
        <dl className="mt-5 space-y-4">
          <div><dt className="text-xs font-semibold uppercase text-muted-foreground">When</dt><dd className="mt-1 break-words text-[15px]">{facts.dateText || <span className="text-muted-foreground/80">Not specified</span>}{facts.networkingText && <p className="mt-1">Networking from {facts.networkingText}</p>}{facts.registrationText && <p className="mt-1 text-sm text-muted-foreground">Registration {facts.registrationText}</p>}</dd></div>
          <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Where</dt><dd className="mt-1 break-words text-[15px]">{facts.venue || <span className="text-muted-foreground/80">Not specified</span>}</dd></div>
          <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Language</dt><dd className="mt-1 break-words text-[15px]">{facts.language || <span className="text-muted-foreground/80">Not specified</span>}</dd></div>
        </dl>
      </>}
      {!facts.name.trim() && <p className="mt-3 text-sm text-muted-foreground">Add a title to prepare for your event.</p>}
      <PrimaryButton disabled={!facts.name.trim() || busy || saving} onClick={() => setGoalStep(true)} className="mt-5 flex items-center justify-center gap-2">Continue to event prep</PrimaryButton>
      <GhostButton disabled={busy || saving} onClick={() => setEditing(!editing)} className="mt-2 flex items-center justify-center gap-2 border-0 bg-transparent text-muted-foreground"><Pencil className="h-4 w-4" /> {editing ? "Done editing" : "Edit details"}</GhostButton>
    </section>}
  </Shell>;
}
