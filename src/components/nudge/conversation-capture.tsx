import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { actions } from "@/lib/nudge/store";
import { validCapture } from "@/lib/nudge/conversation-capture";
import type { ConnectionStatus } from "@/lib/nudge/types";
import { GhostButton, PrimaryButton } from "./ui";

const CONTACT_OPTIONS: { value: ConnectionStatus; label: string }[] = [
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "Other", label: "Email / Message" },
  { value: "Not yet", label: "Not yet" },
];

const FOLLOW_UP_INTENT_OPTIONS: { value: "yes" | "later" | "no"; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "later", label: "Maybe later" },
  { value: "no", label: "No need" },
];

export function ConversationCaptureScreen({ eventId, onBack, initial, onContinue }: {
  eventId: string; onBack: () => void;
  initial?: { name: string; note: string; connectionStatus: ConnectionStatus | null } | undefined;
  onContinue?: (() => void) | undefined;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [showRoleCompany, setShowRoleCompany] = useState(false);
  const [note, setNote] = useState(initial?.note ?? "");
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus | null>(initial?.connectionStatus ?? null);
  const [followUpIntent, setFollowUpIntent] = useState<"yes" | "later" | "no" | null>(null);
  const [saved, setSaved] = useState(false);
  const [savedPersonId, setSavedPersonId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const input = { name, note, connectionStatus };

  if (saved) return <section className="mt-8 animate-rise">
    <h1 role="status" className="font-display text-3xl">Saved.</h1>
    <p className="mt-2 text-sm text-muted-foreground">
      Saved under People{followUpIntent === "yes" || followUpIntent === "later" ? " and added to Follow-ups." : "."}
    </p>
    <PrimaryButton className="mt-6 min-h-11" onClick={onBack}>Back to the event</PrimaryButton>
    <GhostButton className="mt-3 min-h-11 border-0 bg-transparent text-sm text-muted-foreground" onClick={() => {
      setName(""); setRole(""); setCompany(""); setShowRoleCompany(false); setNote(""); setConnectionStatus(null); setFollowUpIntent(null); setSavedPersonId(null); setError(""); setSaved(false);
    }}>Record another conversation</GhostButton>
    <div className="mt-5 flex flex-wrap items-center justify-center gap-5 border-t border-border pt-4 text-sm font-medium text-primary">
      {savedPersonId ? (
        <Link to="/people/$id" params={{ id: savedPersonId }} className="inline-flex min-h-11 items-center">
          Open in People →
        </Link>
      ) : (
        <Link to="/conversations" search={{ event: eventId }} className="inline-flex min-h-11 items-center">
          Open in People →
        </Link>
      )}
      <Link to="/follow-ups" className="inline-flex min-h-11 items-center text-muted-foreground hover:text-primary">
        Go to Follow-ups →
      </Link>
    </div>
  </section>;

  return <section className="mt-6 animate-rise">
    <h1 className="font-display text-[28px] leading-tight">Record a conversation</h1>
    <p className="mt-2 text-sm text-muted-foreground">Save the part you’ll want to remember later.</p>
    <form className="mt-6 space-y-5" onSubmit={(e) => {
      e.preventDefault();
      if (!validCapture(input)) return;
      const hasMeta = Boolean(role.trim() || company.trim() || followUpIntent);
      if (actions.captureConversation(eventId, input, hasMeta ? { role: role || null, company: company || null, followUpIntent } : undefined)) {
        setError("");
        setSavedPersonId(actions.latestEventPersonId(eventId));
        if (onContinue) onContinue();
        else setSaved(true);
      }
      else setError("Couldn’t save on this device. Your note is still here — please try again.");
    }}>
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <label htmlFor="capture-name" className="block text-sm font-medium">Who was it?</label>
          {!showRoleCompany && (
            <button
              type="button"
              onClick={() => setShowRoleCompany(true)}
              className="text-xs font-medium text-primary hover:underline"
            >
              + Add role or company
            </button>
          )}
        </div>
        <input id="capture-name" required maxLength={120} autoComplete="off" placeholder="Name or nickname" value={name} onChange={(e) => setName(e.target.value)} className="min-h-11 w-full rounded-xl border border-input bg-card px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus:border-primary" />
        {showRoleCompany && (
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <input
              aria-label="Role (optional)"
              maxLength={120}
              autoComplete="off"
              placeholder="Role (optional)"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
            />
            <input
              aria-label="Company (optional)"
              maxLength={120}
              autoComplete="off"
              placeholder="Company (optional)"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
            />
          </div>
        )}
      </div>
      <div>
        <label htmlFor="capture-note" className="mb-2 block text-sm font-medium">What do you want to remember?</label>
        <textarea id="capture-note" aria-describedby="capture-note-privacy" required maxLength={4000} rows={4} placeholder="Anything useful — what you talked about, something they mentioned, an idea, or what you said you’d do…" value={note} onChange={(e) => setNote(e.target.value)} className="w-full resize-y rounded-xl border border-input bg-card px-4 py-3 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus:border-primary" />
        <p id="capture-note-privacy" className="mt-1.5 text-xs leading-relaxed text-muted-foreground">Keep notes brief. Avoid adding sensitive or confidential information.</p>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Exchanged contact? <span className="ml-1 text-xs font-normal text-muted-foreground">Optional</span></legend>
        <div className="grid grid-cols-3 gap-2">
          {CONTACT_OPTIONS.map(({ value, label }) => <GhostButton key={value} type="button" aria-pressed={connectionStatus === value} onClick={() => setConnectionStatus(connectionStatus === value ? null : value)} className={`min-h-11 rounded-xl px-2 text-xs sm:text-sm ${connectionStatus === value ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground"}`}>{label}</GhostButton>)}
        </div>
      </fieldset>
      {!onContinue && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Want to follow up? <span className="ml-1 text-xs font-normal text-muted-foreground">Optional</span></legend>
          <div className="grid grid-cols-3 gap-2">
            {FOLLOW_UP_INTENT_OPTIONS.map(({ value, label }) => <GhostButton key={value} type="button" aria-pressed={followUpIntent === value} onClick={() => setFollowUpIntent(followUpIntent === value ? null : value)} className={`min-h-11 rounded-xl px-2 text-xs sm:text-sm ${followUpIntent === value ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground"}`}>{label}</GhostButton>)}
          </div>
        </fieldset>
      )}
      {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}
      <PrimaryButton type="submit" disabled={!validCapture(input)} className="min-h-11 px-3 text-sm">{onContinue ? "Save and continue" : "Save and get back to the event"}</PrimaryButton>
    </form>
    <GhostButton className="mt-2 min-h-11 border-0 bg-transparent text-sm text-muted-foreground" onClick={onBack}>Back to the event</GhostButton>
  </section>;
}