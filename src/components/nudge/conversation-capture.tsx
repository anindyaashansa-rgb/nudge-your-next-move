import { useState } from "react";
import { actions } from "@/lib/nudge/store";
import { CONNECTION_STATUSES, validCapture } from "@/lib/nudge/conversation-capture";
import type { ConnectionStatus } from "@/lib/nudge/types";
import { GhostButton, PrimaryButton } from "./ui";

export function ConversationCaptureScreen({ eventId, onBack, initial, onContinue }: {
  eventId: string; onBack: () => void;
  initial?: { name: string; note: string; connectionStatus: ConnectionStatus | null } | undefined;
  onContinue?: (() => void) | undefined;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus | null>(initial?.connectionStatus ?? null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const input = { name, note, connectionStatus };

  if (saved) return <section className="mt-8 animate-rise">
    <h1 role="status" className="font-display text-3xl">Saved.</h1>
    <PrimaryButton className="mt-7 min-h-11" onClick={onBack}>Back to the event</PrimaryButton>
    <GhostButton className="mt-3 min-h-11 border-0 bg-transparent text-sm text-muted-foreground" onClick={() => {
      setName(""); setNote(""); setConnectionStatus(null); setError(""); setSaved(false);
    }}>Add another conversation</GhostButton>
  </section>;

  return <section className="mt-6 animate-rise">
    <h1 className="font-display text-[28px] leading-tight">Remember this conversation</h1>
    <p className="mt-2 text-sm text-muted-foreground">Save the part you’ll want to remember later.</p>
    <form className="mt-6 space-y-5" onSubmit={(e) => {
      e.preventDefault();
      if (!validCapture(input)) return;
      if (actions.captureConversation(eventId, input)) { setError(""); if (onContinue) onContinue(); else setSaved(true); }
      else setError("Couldn’t save on this device. Your note is still here — please try again.");
    }}>
      <div>
        <label htmlFor="capture-name" className="mb-2 block text-sm font-medium">Who was it?</label>
        <input id="capture-name" required maxLength={120} autoComplete="off" placeholder="Name or nickname" value={name} onChange={(e) => setName(e.target.value)} className="min-h-11 w-full rounded-xl border border-input bg-card px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus:border-primary" />
      </div>
      <div>
        <label htmlFor="capture-note" className="mb-2 block text-sm font-medium">What do you want to remember?</label>
        <textarea id="capture-note" aria-describedby="capture-note-privacy" required maxLength={4000} rows={4} placeholder="Anything useful — what you talked about, something they mentioned, an idea, or what you said you’d do…" value={note} onChange={(e) => setNote(e.target.value)} className="w-full resize-y rounded-xl border border-input bg-card px-4 py-3 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus:border-primary" />
        <p id="capture-note-privacy" className="mt-1.5 text-xs leading-relaxed text-muted-foreground">Keep notes brief. Avoid adding sensitive or confidential information.</p>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Connected already? <span className="ml-1 text-xs font-normal text-muted-foreground">Optional</span></legend>
        <div className="grid grid-cols-3 gap-2">
          {CONNECTION_STATUSES.map((value) => <GhostButton key={value} type="button" aria-pressed={connectionStatus === value} onClick={() => setConnectionStatus(connectionStatus === value ? null : value)} className={`min-h-11 rounded-xl px-2 text-sm ${connectionStatus === value ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground"}`}>{value}</GhostButton>)}
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}
      <PrimaryButton type="submit" disabled={!validCapture(input)} className="min-h-11 px-3 text-sm">{onContinue ? "Save and continue" : "Save and get back to the event"}</PrimaryButton>
    </form>
    <GhostButton className="mt-2 min-h-11 border-0 bg-transparent text-sm text-muted-foreground" onClick={onBack}>Back to the event</GhostButton>
  </section>;
}