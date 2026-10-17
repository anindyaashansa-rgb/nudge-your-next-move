import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { fallbackPrep, professionalContext, targetOptions } from "@/lib/nudge/content";
import { ai, aiGenerate } from "@/lib/nudge/ai.functions";
import { EMPTY_EVENT, EVENT_FIELDS, SAMPLE_EVENT, confirmedEvent, eventSource, normalizeEventFacts, screenshotError, type EventFacts } from "@/lib/nudge/event-input";
import type { Prep } from "@/lib/nudge/types";
import { GhostButton, OptionButton, PrimaryButton, Shell } from "@/components/nudge/ui";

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
  const { profile } = useNudge();
  const fileInput = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<"add" | "manual" | "review" | "target">("add");
  const [facts, setFacts] = useState<EventFacts>({ ...EMPTY_EVENT });
  const [paste, setPaste] = useState("");
  const [image, setImage] = useState("");
  const [imageName, setImageName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sample, setSample] = useState(false);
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
      setImage(dataUrl); setImageName(file.name); setSample(false);
    } catch { setError("Couldn’t open this screenshot. Choose another image."); }
  }

  async function submit() {
    setError(""); setSample(false);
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
      setFacts(next); setStage("review");
    } catch { setError("Couldn’t read these details. Your input is still here; you can enter them manually."); }
    finally { setBusy(false); }
  }

  async function finish(target: string) {
    const confirmed = confirmedEvent(facts, { sourceText: sample ? undefined : paste.trim() || undefined, sourceUrl: sample ? undefined : source.sourceUrl, isSample: sample });
    if (!confirmed || saving) return;
    setSaving(true);
    const id = actions.addEvent({ ...confirmed, target });
    actions.setActive(id);
    const base = fallbackPrep(profile, confirmed.type);
    actions.updateEvent(id, { prep: base });
    void nav({ to: "/prep/$id", params: { id } });
    const result = await ai<Prep>("prep", `${professionalContext(profile?.stage)}; field: ${profile?.industry}; goal: ${profile?.goal}; feels: ${profile?.feeling}; their usual intro: "${profile?.intro}".\nEvent: ${confirmed.name} (${confirmed.type}). Topic: ${confirmed.topic || "n/a"}. Their target: ${target}.`);
    if (result?.anchors?.length) actions.updateEvent(id, { prep: { ...base, ...result } });
  }

  const back = () => {
    setError("");
    if (stage === "target") setStage("review");
    else if (stage === "manual" && editing) setStage("review");
    else setStage("add");
  };

  return <Shell nav={stage === "add"}>
    {stage !== "add" && <GhostButton onClick={back} aria-label="Back" className="mb-5 flex h-11 w-11 items-center justify-center self-start rounded-full border-0 bg-transparent p-0"><ArrowLeft className="h-5 w-5" /></GhostButton>}
    {stage === "add" && <>
      <h1 className="font-display text-3xl">Add an event</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">Drop in whatever you have. Nudge will pull out what matters.</p>
      <label htmlFor="event-source" className="mb-2 mt-7 text-sm font-semibold">Paste a link or event details</label>
      <textarea id="event-source" value={paste} maxLength={12000} disabled={busy} onChange={(e) => { setPaste(e.target.value); setError(""); }} rows={6} placeholder="LinkedIn, Meetup, Luma, Eventbrite, an agenda…" className={inputClass + " min-h-44 resize-y leading-relaxed"} />
      {image && <div className="mt-3 flex items-center gap-3"><img src={image} alt="Selected event screenshot" className="h-16 w-16 rounded-lg border border-border object-contain" /><p className="min-w-0 flex-1 break-all text-sm text-muted-foreground">{imageName}</p><GhostButton disabled={busy} className="w-auto px-3 py-2 text-xs" onClick={() => { setImage(""); setImageName(""); if (fileInput.current) fileInput.current.value = ""; }}>Remove</GhostButton></div>}
      <PrimaryButton disabled={busy || (!paste.trim() && !image)} onClick={submit} className="mt-4 flex items-center justify-center gap-2">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Reading event details…</> : <>Continue <ArrowRight className="h-4 w-4" /></>}</PrimaryButton>
      <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Event screenshot" onChange={(e) => void chooseImage(e.target.files?.[0])} />
      <GhostButton disabled={busy} onClick={() => fileInput.current?.click()} className="mt-3 flex items-center justify-center gap-2 border-0 bg-transparent text-muted-foreground shadow-none"><ImagePlus className="h-4 w-4" /> Upload screenshot</GhostButton>
      <GhostButton disabled={busy} onClick={() => { setEditing(false); setSample(false); setStage("manual"); setError(""); }} className="mt-1 self-center border-0 bg-transparent py-2 text-sm text-muted-foreground underline underline-offset-4">Enter manually</GhostButton>
      {error && <p role="alert" className="mt-3 text-sm leading-relaxed text-foreground">{error}</p>}
      <section className="mt-10 border-t border-border pt-5">
        <p className="text-sm text-muted-foreground">Just exploring?</p>
        <GhostButton disabled={busy} onClick={() => { setFacts({ ...SAMPLE_EVENT }); setSample(true); setError(""); setStage("review"); }} className="mt-1 flex items-center justify-between border-0 bg-transparent px-0 text-left text-sm shadow-none"><span>Try a sample event</span><ArrowRight className="h-4 w-4" /></GhostButton>
        <p className="text-xs text-muted-foreground">Product &amp; AI Community Night · Sample data</p>
      </section>
    </>}
    {stage === "manual" && <>
      <h1 className="font-display text-3xl">{editing ? "Edit event details" : "Enter event details"}</h1>
      <div className="mt-6 space-y-4">{EVENT_FIELDS.map(({ key, label }) => <div key={key}><label htmlFor={`event-${key}`} className="mb-1.5 block text-sm font-medium">{label}{key !== "name" && <span className="ml-1 text-xs text-muted-foreground">(optional)</span>}</label><input id={`event-${key}`} value={facts[key]} onChange={(e) => setFacts({ ...facts, [key]: e.target.value })} maxLength={300} placeholder={key === "name" ? "Event title" : "Not specified"} className={inputClass} /></div>)}</div>
      <PrimaryButton disabled={!facts.name.trim()} onClick={() => setStage("review")} className="mt-7">Review details</PrimaryButton>
    </>}
    {stage === "review" && <>
      <h1 className="font-display text-3xl">I found this</h1>
      {sample && <p className="mt-2 text-sm text-muted-foreground">Sample data · Fictional event</p>}
      {!sample && source.sourceUrl && <p className="mt-3 break-all text-xs leading-relaxed text-muted-foreground">Link kept: {source.sourceUrl}<br />These details came from your pasted text or screenshot, not the link.</p>}
      <dl className="mt-6 divide-y divide-border">{EVENT_FIELDS.map(({ key, label }) => <div key={key} className="py-3.5"><dt className="text-xs text-muted-foreground">{label}</dt><dd className={"mt-1 break-words text-[15px] " + (facts[key] ? "font-medium" : "text-muted-foreground")}>{facts[key] || "Not specified"}</dd></div>)}</dl>
      {!facts.name.trim() && <p className="mt-3 text-sm text-muted-foreground">Add an event title to continue.</p>}
      <PrimaryButton disabled={!facts.name.trim()} onClick={() => setStage("target")} className="mt-6">Looks right</PrimaryButton>
      <GhostButton onClick={() => { setEditing(true); setStage("manual"); }} className="mt-3 flex items-center justify-center gap-2"><Pencil className="h-4 w-4" /> Edit</GhostButton>
    </>}
    {stage === "target" && <div className="animate-rise">
      <p className="text-sm text-muted-foreground">{facts.name}</p>
      <h1 className="mt-1 font-display text-[28px] leading-tight">What's your realistic target for this event?</h1>
      <div className="mt-6 space-y-2.5">{targetOptions(profile).map((target) => <OptionButton key={target} onClick={() => void finish(target)}>{target}</OptionButton>)}</div>
    </div>}
  </Shell>;
}
