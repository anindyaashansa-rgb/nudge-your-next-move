import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ClipboardPaste, Loader2, Zap } from "lucide-react";
import { useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { EVENT_TYPES, PRESETS, fallbackPrep, guessEvent, professionalContext, targetOptions } from "@/lib/nudge/content";
import { ai } from "@/lib/nudge/ai.functions";
import type { Prep } from "@/lib/nudge/types";
import { Chip, OptionButton, PrimaryButton, Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/events/new")({
  head: () => ({
    meta: [
      { title: "Add an event — Nudge" },
      { name: "description", content: "Add an event in 20 seconds and get a tailored prep." },
      { property: "og:title", content: "Add an event — Nudge" },
      { property: "og:description", content: "Add an event in 20 seconds and get a tailored prep." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddEvent,
});

type Draft = { name: string; type: string; date: string; venue: string; topic: string };

function AddEvent() {
  const nav = useNavigate();
  const { profile } = useNudge();
  const [d, setD] = useState<Draft>({ name: "", type: "", date: "", venue: "", topic: "" });
  const [stage, setStage] = useState<"add" | "target" | "making">("add");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [paste, setPaste] = useState("");
  const [parsing, setParsing] = useState(false);

  const doParse = async () => {
    setParsing(true);
    const g = guessEvent(paste);
    setD((x) => ({ ...x, name: g.name || x.name, type: g.type }));
    const r = await ai<{ name: string; type: string; topic: string }>("parse", paste.slice(0, 3000));
    if (r) setD((x) => ({ ...x, name: r.name || x.name, type: EVENT_TYPES.includes(r.type) ? r.type : x.type, topic: r.topic }));
    setParsing(false);
    setPasteOpen(false);
  };

  const finish = async (target: string) => {
    setStage("making");
    const type = d.type || "Other";
    const id = actions.addEvent({ name: d.name.trim(), type, date: d.date || undefined, venue: d.venue || undefined, topic: d.topic || undefined, target });
    actions.setActive(id);
    const base = fallbackPrep(profile, type);
    actions.updateEvent(id, { prep: base });
    nav({ to: "/prep/$id", params: { id } });
    const r = await ai<Prep>(
      "prep",
      `${professionalContext(profile?.stage)}; field: ${profile?.industry}; goal: ${profile?.goal}; feels: ${profile?.feeling}; their usual intro: "${profile?.intro}".\nEvent: ${d.name} (${type}). Topic: ${d.topic || "n/a"}. Their target: ${target}.`,
    );
    if (r?.anchors?.length) actions.updateEvent(id, { prep: { ...base, ...r } });
  };

  if (stage === "making")
    return (
      <Shell nav={false}>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="mt-4 font-display text-2xl">Making your 30-second prep…</p>
          <p className="mt-2 text-muted-foreground">Take a breath. You've got this.</p>
        </div>
      </Shell>
    );

  if (stage === "target")
    return (
      <Shell nav={false}>
        <button onClick={() => setStage("add")} className="-ml-2 self-start rounded-full p-2" aria-label="Back"><ArrowLeft className="h-5 w-5" /></button>
        <div className="animate-rise mt-4">
          <p className="text-sm text-muted-foreground">{d.name}</p>
          <h1 className="mt-1 font-display text-[28px] leading-tight">What's your realistic target for this event?</h1>
          <div className="mt-6 space-y-2.5">{targetOptions(profile).map((t) => <OptionButton key={t} onClick={() => finish(t)}>{t}</OptionButton>)}</div>
        </div>
      </Shell>
    );

  const input = "w-full rounded-2xl border border-border bg-card px-4 py-3.5 text-[15px] outline-none focus:border-primary";
  return (
    <Shell>
      <h1 className="font-display text-3xl">Add an event</h1>
      <p className="mt-1 text-muted-foreground">Takes about 20 seconds.</p>

      <div className="mt-6">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><Zap className="h-3.5 w-3.5" /> One-tap demo</p>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {PRESETS.map((p) => (
            <button key={p.name} onClick={() => { setD({ ...p, date: "" }); setStage("target"); }} className="shrink-0 rounded-2xl border border-border bg-card px-4 py-3 text-left text-sm active:scale-95">
              <span className="block max-w-[11rem] font-medium leading-snug">{p.name}</span>
              <span className="text-xs text-muted-foreground">{p.type}</span>
            </button>
          ))}
        </div>
      </div>

      <button onClick={() => setPasteOpen((o) => !o)} className="mt-5 inline-flex items-center gap-2 self-start rounded-full bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary">
        <ClipboardPaste className="h-4 w-4" /> Paste event description
      </button>
      {pasteOpen && (
        <div className="animate-rise mt-3 space-y-2">
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={4} placeholder="Paste the event page text or link details here" className={input + " resize-none"} />
          <button disabled={!paste.trim() || parsing} onClick={doParse} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40">
            {parsing && <Loader2 className="h-4 w-4 animate-spin" />} Fill it in for me
          </button>
        </div>
      )}

      <div className="mt-6 space-y-4">
        <input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="Event name" className={input} />
        <div className="flex flex-wrap gap-2">{EVENT_TYPES.map((t) => <Chip key={t} selected={d.type === t} onClick={() => setD({ ...d, type: t })}>{t}</Chip>)}</div>
        {d.topic && <p className="text-sm text-muted-foreground">Topic: {d.topic}</p>}
        <div className="grid grid-cols-1 gap-3">
          <input type="datetime-local" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} className={input + " text-muted-foreground"} aria-label="Date and time (optional)" />
          <input value={d.venue} onChange={(e) => setD({ ...d, venue: e.target.value })} placeholder="Venue (optional)" className={input} />
        </div>
      </div>
      <PrimaryButton className="mt-8" disabled={!d.name.trim()} onClick={() => setStage("target")}>Next</PrimaryButton>
    </Shell>
  );
}
