import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ChevronDown, ImagePlus, Loader2, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { fallbackPrep, professionalContext } from "@/lib/nudge/content";
import { ai, aiGenerate } from "@/lib/nudge/ai.functions";
import { EMPTY_EVENT, EVENT_FIELDS, applyEventOverrides, confirmedEvent, eventSource, normalizeEventFacts, screenshotError, topicChips, type EventFacts } from "@/lib/nudge/event-input";
import type { Prep } from "@/lib/nudge/types";
import { GhostButton, PrimaryButton, Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/events/new")({
  head: () => ({ meta: [
    { title: "Add an event — Nudge" },
    { name: "description", content: "Bring your event details or screenshot and review what matters before your networking prep." },
    { property: "og:title", content: "Add an event — Nudge" },
    { property: "og:description", content: "Bring your event details or screenshot and review what matters before your networking prep." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AddEvent,
});

const inputClass = "w-full rounded-2xl border border-border bg-card px-4 py-3.5 text-[15px] outline-none focus:border-primary";

function AddEvent() {
  const nav = useNavigate();
  const extract = useServerFn(aiGenerate);
  const { profile, isDemo } = useNudge();
  useEffect(() => { if (isDemo) actions.exitDemo(); }, [isDemo]);
  const fileInput = useRef<HTMLInputElement>(null);
  const overrides = useRef<Partial<EventFacts>>({});
  const quickCheck = useRef<HTMLElement>(null);
  const [facts, setFacts] = useState<EventFacts>({ ...EMPTY_EVENT });
  const [paste, setPaste] = useState("");
  const [image, setImage] = useState("");
  const [imageName, setImageName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const source = eventSource(paste);

  async function chooseImage(file?: File) {
    if (!file) return;
    const problem = screenshotError(file);
    if (problem) { setError(problem); return; }
    setError("");
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Image unreadable"));
        reader.onerror = () => reject(new Error("Image unreadable"));
        reader.readAsDataURL(file);
      });
      setImage(dataUrl); setImageName(file.name);
    } catch { setError("Couldn’t open this screenshot. Choose another image."); }
  }

  function showReview(manual = false) {
    setReview(true); setExpanded(false); setEditing(manual);
    requestAnimationFrame(() => quickCheck.current?.scrollIntoView({ block: "nearest", behavior: "instant" }));
  }

  async function submit() {
    setError("");
    if (!source.details && !image) {
      setError("I can’t read that link directly yet. Paste the event description or upload a screenshot. Your link is saved here.");
      return;
    }
    setBusy(true);
    try {
      const result = await extract({ data: { kind: "parse", context: source.details, ...(image ? { image } : {}) } });
      if (!result.ok) { setError(result.error); return; }
      const next = normalizeEventFacts(JSON.parse(result.json), image ? undefined : source.details);
      if (!Object.values(next).some(Boolean)) { setError("I couldn’t find event details. Paste more information, upload another screenshot, or enter manually."); return; }
      setFacts(applyEventOverrides(next, overrides.current)); showReview();
    } catch { setError("Couldn’t read these details. Your input is still here; you can enter them manually."); }
    finally { setBusy(false); }
  }

  async function finish() {
    const confirmed = confirmedEvent(facts, { sourceText: paste.trim() || undefined, sourceUrl: source.sourceUrl });
    if (!confirmed || saving) return;
    setSaving(true);
    const id = actions.addEvent(confirmed);
    actions.setActive(id);
    const base = fallbackPrep(profile, confirmed.type);
    actions.updateEvent(id, { prep: base });
    void nav({ to: "/prep/$id", params: { id } });
    const result = await ai<Prep>("prep", `${professionalContext(profile?.stage)}; field: ${profile?.industry}; industry or specialty: ${profile?.specialty || profile?.exploring || "not specified"}; goal: ${profile?.goal}; self-reported challenges: ${profile?.challenges?.join("; ") || "not specified"}. Do not infer personality traits. Their usual intro: "${profile?.intro || "not specified"}".
Confirmed event: ${confirmed.name}. Topics: ${confirmed.topic || "not specified"}. When: ${confirmed.dateText || "not specified"}. Networking: ${confirmed.networkingText || "not specified"}. Venue: ${confirmed.venue || "not specified"}. Language: ${confirmed.language || "not specified"}. Do not invent missing details.`);
    if (result?.anchors?.length) actions.updateEvent(id, { prep: { ...base, ...result } });
  }

  function editField(key: keyof EventFacts, value: string) {
    overrides.current = { ...overrides.current, [key]: value };
    setFacts((current) => ({ ...current, [key]: value }));
  }

  return <Shell>
    <h1 className="font-display text-3xl">Add an event</h1>
    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">Drop in whatever you have. Nudge will pull out what matters.</p>
    {expanded ? <div className={review ? "mt-4" : "mt-7"}>
      <label htmlFor="event-source" className="mb-2 block text-sm font-semibold">Paste a link or event details</label>
      <textarea id="event-source" value={paste} maxLength={12000} disabled={busy || saving} onChange={(e) => { setPaste(e.target.value); setError(""); }} rows={review ? 3 : 6} placeholder="LinkedIn, Meetup, Luma, Eventbrite, an agenda…" className={inputClass + " resize-y leading-relaxed"} />
      {image && <div className="mt-3 flex items-center gap-3"><img src={image} alt="Selected event screenshot" className="h-16 w-16 rounded-lg border border-border object-contain" /><p className="min-w-0 flex-1 break-all text-sm text-muted-foreground">{imageName}</p><GhostButton disabled={busy} className="w-auto px-3 py-2 text-xs" onClick={() => { setImage(""); setImageName(""); if (fileInput.current) fileInput.current.value = ""; }}>Remove</GhostButton></div>}
      {review ? <GhostButton disabled={busy || (!paste.trim() && !image)} onClick={submit} className="mt-3 flex items-center justify-center gap-2">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Reading event details…</> : "Read updated source"}</GhostButton> : <PrimaryButton disabled={busy || (!paste.trim() && !image)} onClick={submit} className="mt-4 flex items-center justify-center gap-2">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Reading event details…</> : <>Continue <ArrowRight className="h-4 w-4" /></>}</PrimaryButton>}
    </div> : <GhostButton onClick={() => setExpanded(true)} className="mt-5 flex items-center justify-between gap-3 border-0 bg-muted/50 px-3 py-3 text-left text-xs text-muted-foreground"><span className="min-w-0 truncate">{paste.trim() || imageName || "Paste a link or event details"}</span><ChevronDown className="h-4 w-4 shrink-0" /></GhostButton>}
    <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Event screenshot" onChange={(e) => void chooseImage(e.target.files?.[0])} />
    <div className="mt-2 grid grid-cols-2 gap-2">
      <GhostButton disabled={busy || saving} onClick={() => { setExpanded(true); fileInput.current?.click(); }} className="flex items-center justify-center gap-2 border-0 bg-transparent px-1 text-[13px] text-muted-foreground shadow-none"><ImagePlus className="h-4 w-4 shrink-0" /> Upload screenshot</GhostButton>
      <GhostButton disabled={busy || saving} onClick={() => { showReview(true); setError(""); }} className="flex items-center justify-center gap-2 border-0 bg-transparent px-1 text-[13px] text-muted-foreground shadow-none"><Pencil className="h-4 w-4 shrink-0" /> Enter manually</GhostButton>
    </div>
    {error && <p role="alert" className="mt-3 text-sm leading-relaxed text-foreground">{error}</p>}
    {review && <section ref={quickCheck} className="mt-5 border-t border-border pt-5">
      <h2 className="text-sm font-semibold text-primary">Quick check</h2>
      {editing ? <div className="mt-4 space-y-4">{EVENT_FIELDS.map(({ key, label }) => <div key={key}>
        <label htmlFor={`event-${key}`} className="mb-1.5 block text-sm font-medium">{key === "name" ? "Title" : key === "topic" ? "Topics" : label}{key !== "name" && <span className="ml-1 text-xs text-muted-foreground">(optional)</span>}</label>
        <input id={`event-${key}`} value={facts[key]} disabled={saving} onChange={(e) => editField(key, e.target.value)} maxLength={300} placeholder={key === "name" ? "Event name" : "Not specified"} className={inputClass} />
      </div>)}</div> : <>
        <h3 className="mt-3 break-words font-display text-2xl leading-snug">{facts.name || "Not specified"}</h3>
        {topicChips(facts.topic).length > 0 && <div className="mt-3 flex flex-wrap gap-2">{topicChips(facts.topic).map((topic) => <span key={topic} className="max-w-full break-words rounded-full bg-primary/10 px-3 py-1.5 text-xs text-primary">{topic}</span>)}</div>}
        <dl className="mt-5 space-y-4">
          <div><dt className="text-xs font-semibold uppercase text-muted-foreground">When</dt><dd className="mt-1 break-words text-[15px]">{facts.dateText || "Not specified"}{facts.networkingText && <p className="mt-1">Networking from {facts.networkingText}</p>}{facts.registrationText && <p className="mt-1 text-sm text-muted-foreground">Registration {facts.registrationText}</p>}</dd></div>
          <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Where</dt><dd className="mt-1 break-words text-[15px]">{facts.venue || "Not specified"}</dd></div>
          <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Language</dt><dd className="mt-1 break-words text-[15px]">{facts.language || "Not specified"}</dd></div>
        </dl>
      </>}
      {!facts.name.trim() && <p className="mt-3 text-sm text-muted-foreground">Add a title to prepare for your event.</p>}
      <PrimaryButton disabled={!facts.name.trim() || busy || saving} onClick={() => void finish()} className="mt-6 flex items-center justify-center gap-2">Looks right — prep me <ArrowRight className="h-4 w-4" /></PrimaryButton>
      <GhostButton disabled={busy || saving} onClick={() => setEditing(!editing)} className="mt-2 flex items-center justify-center gap-2 border-0 bg-transparent text-muted-foreground"><Pencil className="h-4 w-4" /> {editing ? "Done editing" : "Edit details"}</GhostButton>
    </section>}
  </Shell>;
}
