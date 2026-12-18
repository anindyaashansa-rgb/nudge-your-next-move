import { useState } from "react";
import type { ConnectionStatus, NudgeState, Person } from "@/lib/nudge/types";
import { validCapture } from "@/lib/nudge/conversation-capture";
import { actions } from "@/lib/nudge/store";
import { GhostButton, PrimaryButton } from "./ui";
import { VoiceNoteButton } from "./voice-note-button";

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

export function RelationshipCapture({
  state,
  person,
  defaultEventId,
  isDemo,
  onDone,
}: {
  state: NudgeState;
  person?: Person | undefined;
  defaultEventId?: string | undefined;
  isDemo: boolean;
  onDone: (personId?: string) => void;
}) {
  const existingPeople = state.people ?? [];
  const initialEventId = defaultEventId && state.events.some((ev) => ev.id === defaultEventId) ? defaultEventId : "";
  const [mode, setMode] = useState<"new" | "existing">(person ? "existing" : "new");
  const [selectedPersonId, setSelectedPersonId] = useState(person?.id ?? existingPeople[0]?.id ?? "");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [note, setNote] = useState("");
  const [eventChoice, setEventChoice] = useState(initialEventId);
  const [newEventName, setNewEventName] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus | null>(null);
  const [followUpIntent, setFollowUpIntent] = useState<"yes" | "later" | "no" | null>(null);
  const [error, setError] = useState("");

  const activeMode = person ? "existing" : mode;
  const targetPersonId = person ? person.id : selectedPersonId || existingPeople[0]?.id || "";
  const needsNewEventName = eventChoice === "__new__";
  const resolvedEventId = needsNewEventName ? "" : eventChoice;
  const eventReady = !needsNewEventName || Boolean(newEventName.trim());

  const canSubmit =
    eventReady &&
    (activeMode === "new"
      ? validCapture({ name, note, connectionStatus })
      : Boolean(targetPersonId && note.trim() && note.length <= 4000));

  return (
    <form
      className="mt-5 animate-rise space-y-4 rounded-3xl border border-border bg-card p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSubmit) return;
        const quickEvent = needsNewEventName ? newEventName.trim() : "";
        if (activeMode === "new") {
          const savedPersonId = actions.recordPersonConversation(
            { name, note, connectionStatus },
            isDemo,
            resolvedEventId,
            { role: role || null, company: company || null, newEventName: quickEvent, followUpIntent },
          );
          if (savedPersonId) {
            setError("");
            onDone(savedPersonId);
          } else {
            setError("Couldn’t save on this device. Your note is still here, please try again.");
          }
          return;
        }
        if (actions.addInteraction(targetPersonId, note, isDemo, resolvedEventId, connectionStatus, quickEvent, followUpIntent)) {
          setError("");
          onDone(targetPersonId);
        } else {
          setError("Couldn’t save on this device. Your note is still here, please try again.");
        }
      }}
    >
      {!person && existingPeople.length > 0 && (
        <div role="group" aria-label="Who is this conversation with?" className="grid grid-cols-2 gap-2">
          <GhostButton
            type="button"
            aria-pressed={activeMode === "new"}
            onClick={() => {
              setMode("new");
              setError("");
            }}
            className={`min-h-11 rounded-xl px-3 py-2 text-sm ${activeMode === "new" ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground"}`}
          >
            Someone new
          </GhostButton>
          <GhostButton
            type="button"
            aria-pressed={activeMode === "existing"}
            onClick={() => {
              setMode("existing");
              setSelectedPersonId(selectedPersonId || existingPeople[0]?.id || "");
              setError("");
            }}
            className={`min-h-11 rounded-xl px-3 py-2 text-sm ${activeMode === "existing" ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground"}`}
          >
            Someone I’ve met
          </GhostButton>
        </div>
      )}

      {!person && activeMode === "new" && (
        <>
          <div>
            <label htmlFor="rel-capture-name" className="mb-1.5 block text-sm font-medium">
              Who did you meet?
            </label>
            <input
              id="rel-capture-name"
              required
              maxLength={120}
              autoComplete="off"
              placeholder="Name or nickname"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-input bg-background px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="rel-capture-role" className="mb-1 block text-xs font-medium text-muted-foreground">
                Role <span className="font-normal">· Optional</span>
              </label>
              <input
                id="rel-capture-role"
                aria-label="Role (optional)"
                maxLength={120}
                autoComplete="off"
                placeholder="e.g. Product Lead"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="rel-capture-company" className="mb-1 block text-xs font-medium text-muted-foreground">
                Company <span className="font-normal">· Optional</span>
              </label>
              <input
                id="rel-capture-company"
                aria-label="Company (optional)"
                maxLength={120}
                autoComplete="off"
                placeholder="e.g. Stripe"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
              />
            </div>
          </div>
        </>
      )}

      {!person && activeMode === "existing" && (
        <div>
          <label htmlFor="rel-capture-person" className="mb-1.5 block text-sm font-medium">
            Choose person
          </label>
          <select
            id="rel-capture-person"
            aria-label="Existing person"
            value={targetPersonId}
            onChange={(e) => setSelectedPersonId(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-base outline-none focus:border-primary"
          >
            {existingPeople.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="rel-capture-note" className="block text-sm font-medium">
            What do you want to remember?
          </label>
          <VoiceNoteButton value={note} onChange={setNote} maxLength={4000} />
        </div>
        <textarea
          id="rel-capture-note"
          aria-label="New interaction note"
          required
          maxLength={4000}
          rows={4}
          placeholder="What you talked about, something they mentioned, or what you said you’d share…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus:border-primary"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Keep notes brief. Avoid sensitive or confidential information.
        </p>
      </div>

      <div>
        <label htmlFor="rel-capture-event" className="mb-1.5 block text-sm font-medium">
          Where did you talk? <span className="ml-1 text-xs font-normal text-muted-foreground">Optional</span>
        </label>
        <select
          id="rel-capture-event"
          aria-label="Interaction event"
          value={eventChoice}
          onChange={(e) => setEventChoice(e.target.value)}
          className="min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
        >
          <option value="">Outside an event (coffee chat, intro, catch-up)</option>
          {state.events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
          <option value="__new__">+ Type a new event name…</option>
        </select>
        {needsNewEventName && (
          <input
            aria-label="New event name"
            required
            maxLength={200}
            autoComplete="off"
            placeholder="e.g. Warsaw FinTech Night"
            value={newEventName}
            onChange={(e) => setNewEventName(e.target.value)}
            className="mt-2.5 min-h-11 w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
          />
        )}
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          Exchanged contact? <span className="ml-1 text-xs font-normal text-muted-foreground">Optional</span>
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {CONTACT_OPTIONS.map(({ value, label }) => (
            <GhostButton
              key={value}
              type="button"
              aria-pressed={connectionStatus === value}
              onClick={() => setConnectionStatus(connectionStatus === value ? null : value)}
              className={`min-h-11 rounded-xl px-2 py-2 text-xs sm:text-sm ${connectionStatus === value ? "border-primary bg-primary/10 text-foreground" : "bg-background text-muted-foreground"}`}
            >
              {label}
            </GhostButton>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          Want to follow up? <span className="ml-1 text-xs font-normal text-muted-foreground">Optional</span>
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {FOLLOW_UP_INTENT_OPTIONS.map(({ value, label }) => (
            <GhostButton
              key={value}
              type="button"
              aria-pressed={followUpIntent === value}
              onClick={() => setFollowUpIntent(followUpIntent === value ? null : value)}
              className={`min-h-11 rounded-xl px-2 py-2 text-xs sm:text-sm ${followUpIntent === value ? "border-primary bg-primary/10 text-foreground" : "bg-background text-muted-foreground"}`}
            >
              {label}
            </GhostButton>
          ))}
        </div>
      </fieldset>

      {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}

      <div className="flex flex-col gap-2 pt-1">
        <PrimaryButton type="submit" disabled={!canSubmit} className="min-h-11 py-3.5 text-sm">
          {person ? "Save interaction" : "Save conversation"}
        </PrimaryButton>
        <GhostButton
          type="button"
          onClick={() => onDone()}
          className="min-h-11 border-0 bg-transparent py-2.5 text-sm text-muted-foreground"
        >
          Cancel
        </GhostButton>
      </div>
    </form>
  );
}
