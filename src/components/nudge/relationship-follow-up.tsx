import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, ExternalLink, MessageSquare } from "lucide-react";
import type { NudgeState, Person } from "@/lib/nudge/types";
import { actions } from "@/lib/nudge/store";
import {
  EMPTY_FOLLOW_UP,
  latestConnectionStatus,
  linkedInSearchUrl,
  reconnectReasons,
  RELATIONSHIP_FOLLOW_UP_LABELS,
  relationshipDraft,
} from "@/lib/nudge/relationship-follow-up";
import { connectionLabel } from "@/lib/nudge/conversation-capture";
import { Button } from "@/components/ui/button";
import { CopyButton } from "./ui";

const OUTCOME_META = {
  sent: { buttonLabel: "Mark message sent", defaultDetail: "Sent follow-up message", badge: "Message sent" },
  replied: { buttonLabel: "Log reply", defaultDetail: "Received a reply", badge: "Replied" },
  commitment_completed: {
    buttonLabel: "Mark commitment done",
    defaultDetail: "Completed my commitment",
    badge: "Commitment completed",
  },
} as const;

export function RelationshipFollowUp({
  state,
  person,
  isDemo,
}: {
  state: NudgeState;
  person: Person;
  isDemo: boolean;
}) {
  const f = person.followUp ?? EMPTY_FOLLOW_UP;
  const reasons = reconnectReasons(state, person);
  const defaultReasonId = f.reasonId ?? (reasons.length === 1 ? (reasons[0]?.id ?? "") : "");
  const [draft, setDraft] = useState(f.draft);
  const [reasonId, setReasonId] = useState(defaultReasonId);
  const [date, setDate] = useState(f.dueDate ?? "");
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const [changingContact, setChangingContact] = useState(false);
  const [outcome, setOutcome] = useState<"sent" | "replied" | "commitment_completed" | null>(null);
  const [detail, setDetail] = useState("");

  const save = (ok: boolean, successMsg = "") => {
    setError(ok ? "" : "Couldn’t save on this device. Check your selection and try again.");
    if (ok && successMsg) setSavedNotice(successMsg);
    return ok;
  };

  const activeReasonId = reasonId && reasons.some((r) => r.id === reasonId) ? reasonId : (reasons.length === 1 ? (reasons[0]?.id ?? "") : "");
  const selected = reasons.find((r) => r.id === activeReasonId);
  const contactStatus = latestConnectionStatus(state, person.id);
  const notConnectedYet = contactStatus === "Not yet" || contactStatus === null;

  return (
    <section className="mt-8 border-t border-border pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl">Follow up & reconnect</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {RELATIONSHIP_FOLLOW_UP_LABELS[f.status]}
            {f.dueDate ? ` · Remind on ${f.dueDate}` : ""}
          </p>
        </div>
        <Link to="/follow-ups" className="text-xs font-medium text-primary hover:underline">
          All Follow-ups →
        </Link>
      </div>

      {/* Actionable bridge when contact hasn't been exchanged yet */}
      {notConnectedYet || changingContact ? (
        <div
          aria-label="Connect first"
          className="mt-4 rounded-2xl border border-primary/25 bg-primary/[0.05] p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
            {contactStatus === "Not yet" ? "Not connected yet" : "Contact channel not recorded"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Find {person.name} while your memory is fresh, or record how you connected.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={linkedInSearchUrl(person)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-primary/40 bg-background px-3.5 py-2 text-xs font-semibold text-primary hover:bg-primary/10"
            >
              Find on LinkedIn
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 text-xs"
              onClick={() => {
                if (save(actions.updatePersonConnection(person.id, "LinkedIn", isDemo), "Marked as connected on LinkedIn.")) {
                  setChangingContact(false);
                }
              }}
            >
              <Check className="h-3.5 w-3.5" />
              Connected on LinkedIn
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 text-xs"
              onClick={() => {
                if (save(actions.updatePersonConnection(person.id, "Other", isDemo), "Marked as email / message exchanged.")) {
                  setChangingContact(false);
                }
              }}
            >
              <Check className="h-3.5 w-3.5" />
              Have Email / Message
            </Button>
            {changingContact && (
              <Button type="button" variant="ghost" className="min-h-11 text-xs" onClick={() => setChangingContact(false)}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs">
          <span className="text-muted-foreground">{connectionLabel(contactStatus)}</span>
          <button
            type="button"
            onClick={() => setChangingContact(true)}
            className="font-medium text-primary hover:underline"
          >
            Update
          </button>
        </div>
      )}

      {/* Grounded follow-up drafting */}
      <div className="mt-4 rounded-2xl border border-border bg-card p-4">
        {!reasons.length ? (
          <div>
            <p className="text-sm font-medium">No confirmed reason to follow up yet</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Approve a reason or commitment in Relationship memory above, or add one only if there’s something genuine you want to continue.
            </p>
          </div>
        ) : (
          <>
            {reasons.length > 1 ? (
              <label className="block text-xs font-medium text-muted-foreground">
                Confirmed reason to reference
                <select
                  aria-label="Approved reason"
                  value={selected?.id ?? ""}
                  onChange={(e) => {
                    setReasonId(e.target.value);
                    setDraft("");
                    setSavedNotice("");
                  }}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  <option value="">Choose a confirmed reason</option>
                  {reasons.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.text}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">Grounded in confirmed memory</p>
                <p className="mt-1 break-words text-sm">{selected?.text}</p>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                disabled={!selected}
                onClick={() => {
                  try {
                    if (selected) {
                      const next = relationshipDraft(state, person, selected.id, {
                        shortInvite: contactStatus === "Not yet",
                      });
                      if (
                        save(
                          actions.saveRelationshipFollowUp(
                            person.id,
                            { draft: next, reasonId: selected.id, status: "draft_ready" },
                            isDemo,
                          ),
                        )
                      ) {
                        setDraft(next);
                        setSavedNotice("");
                      }
                    }
                  } catch {
                    setError("That reason changed. Choose a current confirmed reason.");
                  }
                }}
              >
                <MessageSquare className="h-4 w-4 text-primary" />
                {contactStatus === "Not yet" ? "Draft short connection note" : draft ? "Regenerate draft" : "Create draft"}
              </Button>
              {contactStatus === "Not yet" && (
                <span className="text-xs text-muted-foreground">Sized for a LinkedIn invite</span>
              )}
            </div>

            {selected && draft && (
              <div className="mt-4 border-t border-border pt-4">
                <label className="block text-xs font-medium text-muted-foreground">
                  Editable draft · Review before sending
                  <textarea
                    aria-label="Relationship draft"
                    rows={contactStatus === "Not yet" ? 4 : 6}
                    maxLength={3000}
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      setSavedNotice("");
                    }}
                    className="mt-1.5 w-full rounded-xl border border-input bg-background p-3 text-base leading-relaxed text-foreground outline-none focus:border-primary"
                  />
                </label>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <Button
                    className="min-h-11"
                    disabled={!draft.trim()}
                    onClick={() =>
                      save(
                        actions.saveRelationshipFollowUp(
                          person.id,
                          { draft, reasonId: selected.id, status: "draft_ready" },
                          isDemo,
                        ),
                        "Draft saved.",
                      )
                    }
                  >
                    Save draft
                  </Button>
                  <CopyButton text={draft} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Nothing is sent automatically · Copying does not mark this as sent.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* In-app reminder tracking */}
      <form
        className="mt-4 rounded-2xl border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          save(
            actions.saveRelationshipFollowUp(
              person.id,
              { dueDate: date || null, status: f.status === "draft_ready" ? "draft_ready" : "later" },
              isDemo,
            ),
            date ? `Reminder saved for ${date}.` : "Follow-up updated.",
          );
        }}
      >
        <label className="block text-xs font-medium text-muted-foreground">
          In-app reminder date (checked when you open Nudge)
          <input
            type="date"
            aria-label="Follow-up date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" disabled={!date}>
            Save reminder
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11 text-muted-foreground"
            onClick={() => {
              if (save(actions.saveRelationshipFollowUp(person.id, { dueDate: null, status: "no_follow_up" }, isDemo), "Marked as no follow-up needed.")) {
                setDate("");
              }
            }}
          >
            No follow-up needed
          </Button>
        </div>
      </form>

      {/* Explicit user-recorded outcomes */}
      <div className="mt-4 rounded-2xl border border-border bg-card p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Record what happened</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(["sent", "replied", "commitment_completed"] as const)
            .filter((k) => k !== "commitment_completed" || reasons.some((r) => r.category === "commitment"))
            .map((k) => (
              <Button
                key={k}
                type="button"
                variant="outline"
                className="min-h-11 text-xs"
                onClick={() => {
                  setOutcome(k);
                  setDetail(OUTCOME_META[k].defaultDetail);
                }}
              >
                {OUTCOME_META[k].buttonLabel}
              </Button>
            ))}
        </div>

        {outcome && (
          <form
            className="mt-3 space-y-2.5 border-t border-border pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (save(actions.recordRelationshipOutcome(person.id, outcome, detail, isDemo), `${OUTCOME_META[outcome].badge} recorded.`)) {
                setOutcome(null);
              }
            }}
          >
            <label className="block text-xs font-medium text-muted-foreground">
              Short note (optional to edit)
              <input
                aria-label="Recorded outcome"
                required
                maxLength={500}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button className="min-h-11" disabled={!detail.trim()}>
                Confirm
              </Button>
              <Button type="button" variant="ghost" className="min-h-11" onClick={() => setOutcome(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        {f.outcomes.length > 0 && (
          <ul className="mt-3 divide-y divide-border/70 border-t border-border pt-2">
            {f.outcomes.map((o, i) => (
              <li key={i} className="py-2 break-words text-sm">
                <span className="text-xs font-medium text-primary">
                  {OUTCOME_META[o.kind].badge} · {new Date(o.at).toLocaleDateString()}
                </span>
                <p className="mt-0.5 text-muted-foreground">{o.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {savedNotice && <p role="status" className="mt-3 text-xs text-primary">{savedNotice}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </section>
  );
}
