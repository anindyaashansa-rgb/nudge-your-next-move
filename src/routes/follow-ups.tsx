import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, Check, ChevronRight, Clock, Copy, ExternalLink } from "lucide-react";
import { useState, type ReactNode } from "react";
import { PrimaryButton, ProfileLink, Shell, Wordmark } from "@/components/nudge/ui";
import { actions, useNudge } from "@/lib/nudge/store";
import { relationshipCaptures } from "@/lib/nudge/relationship-memory";
import {
  downloadFollowUpCalendarIcs,
  dueFollowUp,
  EMPTY_FOLLOW_UP,
  latestConnectionStatus,
  linkedInSearchUrl,
  localOffsetDate,
  localToday,
  openCommitmentsForPerson,
  personContextSummary,
  reconnectReasons,
} from "@/lib/nudge/relationship-follow-up";
import type { Person } from "@/lib/nudge/types";

export const Route = createFileRoute("/follow-ups")({
  head: () => ({
    meta: [
      { title: "Follow-ups — Nudge" },
      { name: "description", content: "See who needs a follow-up, review grounded reasons to reconnect, and track your reminders." },
      { property: "og:title", content: "Follow-ups — Nudge" },
      { property: "og:description", content: "Follow up thoughtfully with real context and reliable reminders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FollowUpsPage,
});

function QuickCopyDraftButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={async () => {
          setFailed(false);
          setCopied(false);
          try {
            if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            setFailed(true);
          }
        }}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {copied ? <Check aria-hidden="true" className="h-3.5 w-3.5 text-primary" /> : <Copy aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />}
        {copied ? "Copied draft" : "Copy draft"}
      </button>
      {failed && <span role="status" className="text-xs text-muted-foreground">Open person to select & copy</span>}
    </span>
  );
}

function FollowUpsPage() {
  const state = useNudge();
  const [statusNotice, setStatusNotice] = useState("");
  if (!state.hydrated) return <div className="min-h-screen bg-background" />;

  const people = state.people ?? [];
  const captures = relationshipCaptures(state);
  const today = localToday();

  const latestCaptureFor = (person: Person) =>
    captures
      .filter((x) => x.capture.personId === person.id)
      .sort((a, b) => b.capture.capturedAt - a.capture.capturedAt)[0];

  const latestAt = (person: Person) => latestCaptureFor(person)?.capture.capturedAt ?? 0;

  const sorted = [...people].sort((a, b) => latestAt(b) - latestAt(a));

  const dueNow: Person[] = [];
  const readyToReachOut: Person[] = [];
  const needsReview: Person[] = [];
  const settled: Person[] = [];

  for (const person of sorted) {
    const f = person.followUp ?? EMPTY_FOLLOW_UP;
    const reasons = reconnectReasons(state, person);
    if (f.status === "sent" || f.status === "replied" || f.status === "no_follow_up") {
      settled.push(person);
    } else if (dueFollowUp(person, today)) {
      dueNow.push(person);
    } else if (f.status === "draft_ready" || f.status === "later" || reasons.length > 0) {
      readyToReachOut.push(person);
    } else {
      needsReview.push(person);
    }
  }

  const openCommitments = sorted
    .map((person) => ({ person, items: openCommitmentsForPerson(state, person) }))
    .filter((entry) => entry.items.length > 0);

  const allCaughtUp =
    people.length > 0 &&
    dueNow.length === 0 &&
    openCommitments.length === 0 &&
    readyToReachOut.length === 0 &&
    needsReview.length === 0;

  const FollowUpItem = ({
    person,
    badge,
    subtext,
    showLinkedInBridge = false,
    quickActions,
  }: {
    person: Person;
    badge: string;
    subtext: string;
    showLinkedInBridge?: boolean;
    quickActions?: ReactNode;
  }) => {
    const context = personContextSummary(state, person);
    const contactStatus = latestConnectionStatus(state, person.id);
    const needsConnection = showLinkedInBridge && (contactStatus === "Not yet" || contactStatus === null);

    return (
      <div className="py-4">
        <Link
          to="/people/$id"
          params={{ id: person.id }}
          className="flex min-h-11 items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="break-words text-base font-semibold">{person.name}</h3>
              <span className="text-xs font-medium text-primary">{badge}</span>
            </div>
            {context && <p className="mt-0.5 truncate text-xs text-muted-foreground">{context}</p>}
            <p className="mt-1 line-clamp-2 break-words text-sm text-muted-foreground">{subtext}</p>
          </div>
          <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Link>

        {(needsConnection || quickActions) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {needsConnection && (
              <a
                href={linkedInSearchUrl(person)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/[0.06] px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring"
              >
                {contactStatus === "Not yet" ? "Not connected yet · Find on LinkedIn" : "Find on LinkedIn"}
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </a>
            )}
            {quickActions}
          </div>
        )}
      </div>
    );
  };

  const renderFollowUpActions = (person: Person, allowSnooze: boolean) => {
    const f = person.followUp ?? EMPTY_FOLLOW_UP;
    const hasDraft = Boolean(f.draft.trim());
    if (!hasDraft && !allowSnooze) return null;

    return (
      <>
        {hasDraft && (
          <>
            <QuickCopyDraftButton text={f.draft} />
            <button
              type="button"
              onClick={() => {
                if (actions.recordRelationshipOutcome(person.id, "sent", "Sent follow-up message", state.isDemo)) {
                  setStatusNotice(`Marked message to ${person.name} as sent.`);
                }
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Check aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
              Mark sent
            </button>
          </>
        )}
        {f.dueDate && (
          <button
            type="button"
            onClick={() => {
              if (downloadFollowUpCalendarIcs(state, person, f.dueDate)) {
                setStatusNotice(`Downloaded calendar reminder for ${person.name} (${f.dueDate}).`);
              }
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <CalendarPlus aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
            Add to calendar
          </button>
        )}
        {allowSnooze && (
          <button
            type="button"
            onClick={() => {
              const nextDate = localOffsetDate(3);
              if (
                actions.saveRelationshipFollowUp(
                  person.id,
                  { dueDate: nextDate, status: f.status === "draft_ready" ? "draft_ready" : "later" },
                  state.isDemo,
                )
              ) {
                setStatusNotice(`Snoozed ${person.name}’s reminder to ${nextDate}.`);
              }
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Clock aria-hidden="true" className="h-3.5 w-3.5" />
            Snooze +3d
          </button>
        )}
      </>
    );
  };

  return (
    <Shell>
      <header className="flex items-center justify-between">
        <Wordmark />
        <ProfileLink />
      </header>
      <h1 className="mt-8 font-display text-3xl">Follow-ups</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Reach out when you have a genuine reason. Nothing is sent automatically.
      </p>

      {statusNotice && (
        <p role="status" className="mt-3 rounded-xl border border-primary/25 bg-primary/[0.06] px-3.5 py-2 text-xs font-medium text-primary">
          {statusNotice}
        </p>
      )}

      {people.length === 0 ? (
        <section className="mt-8 rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h2 className="text-base font-semibold">No follow-ups yet</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Record someone you met in People first. Nudge helps you organise what mattered, spot real reasons to reconnect, and set reminders.
          </p>
          <Link to="/conversations" search={{}} className="mt-5 block">
            <PrimaryButton type="button" className="py-3.5 text-sm">Go to People</PrimaryButton>
          </Link>
        </section>
      ) : (
        <div className="mt-6 space-y-7">
          {allCaughtUp && (
            <section aria-label="All caught up" className="rounded-3xl border border-border bg-card p-5 shadow-soft">
              <h2 className="text-base font-semibold">You’re all caught up</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                No pending follow-ups or open commitments right now. Your completed follow-ups stay saved below whenever you want to reconnect again.
              </p>
            </section>
          )}

          {dueNow.length > 0 && (
            <section aria-label="Due now" className="rounded-2xl border border-primary/25 bg-primary/[0.06] px-4 py-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">Due now</h2>
              <div className="mt-1 divide-y divide-border/70">
                {dueNow.map((person) => {
                  const f = person.followUp ?? EMPTY_FOLLOW_UP;
                  const reasons = reconnectReasons(state, person);
                  const reason = reasons[0];
                  const latest = latestCaptureFor(person);
                  const hasGroundedReason = reasons.length > 0 || Boolean(f.draft.trim());
                  const badge = hasGroundedReason
                    ? `Due · ${f.dueDate ?? today}`
                    : `Due · ${f.dueDate ?? today} · Confirm a reason`;
                  const subtext =
                    f.draft ||
                    reason?.text ||
                    (latest?.capture.note ? `Open to confirm a reason · “${latest.capture.note}”` : "Reminder due. Open to confirm a reason");

                  return (
                    <FollowUpItem
                      key={person.id}
                      person={person}
                      badge={badge}
                      subtext={subtext}
                      showLinkedInBridge
                      quickActions={renderFollowUpActions(person, true)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {openCommitments.length > 0 && (
            <section aria-label="Open commitments" className="rounded-2xl border border-border bg-card px-4 py-3 shadow-soft">
              <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">
                Open commitments ({openCommitments.length})
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Promises you confirmed from your notes. They stay here even after a message is sent until you mark them done.
              </p>
              <div className="mt-1 divide-y divide-border">
                {openCommitments.map(({ person, items }) => {
                  const summary = items.map((m) => m.text).join(" · ");
                  const f = person.followUp ?? EMPTY_FOLLOW_UP;
                  const badge =
                    f.status === "sent"
                      ? "Message sent · Commitment open"
                      : f.status === "replied"
                        ? "Replied · Commitment open"
                        : items.length > 1
                          ? `${items.length} commitments open`
                          : "Commitment open";
                  return (
                    <FollowUpItem
                      key={`commitment-${person.id}`}
                      person={person}
                      badge={badge}
                      subtext={summary}
                      quickActions={
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              actions.recordRelationshipOutcome(
                                person.id,
                                "commitment_completed",
                                "Completed my commitment",
                                state.isDemo,
                              )
                            ) {
                              setStatusNotice(`Marked commitment for ${person.name} as done.`);
                            }
                          }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/[0.06] px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <Check aria-hidden="true" className="h-3.5 w-3.5" />
                          Mark commitment done
                        </button>
                      }
                    />
                  );
                })}
              </div>
            </section>
          )}

          {readyToReachOut.length > 0 && (
            <section aria-label="Ready to follow up">
              <h2 className="border-b border-border pb-2 text-xs font-semibold uppercase tracking-[0.1em] text-primary">
                Ready to reach out
              </h2>
              <div className="divide-y divide-border">
                {readyToReachOut.map((person) => {
                  const f = person.followUp ?? EMPTY_FOLLOW_UP;
                  const reasons = reconnectReasons(state, person);
                  const reason = reasons[0];
                  const pending = person.memory.filter((m) => !m.stale && m.decision === "pending").length;
                  const latest = latestCaptureFor(person);

                  const badge =
                    f.status === "draft_ready"
                      ? f.dueDate
                        ? `Draft ready · ${f.dueDate}`
                        : "Draft ready"
                      : reasons.length > 0
                        ? f.dueDate
                          ? `Scheduled · ${f.dueDate}`
                          : "Reason confirmed"
                        : f.dueDate
                          ? `Planned · ${f.dueDate} · Confirm a reason`
                          : "Planned · Confirm a reason";

                  const subtext =
                    f.draft ||
                    reason?.text ||
                    (pending > 0
                      ? `${pending} suggestion${pending !== 1 ? "s" : ""} pending. Open to confirm a reason before drafting`
                      : latest?.capture.note || "Open to confirm a genuine reason before drafting");

                  return (
                    <FollowUpItem
                      key={person.id}
                      person={person}
                      badge={badge}
                      subtext={subtext}
                      showLinkedInBridge
                      quickActions={renderFollowUpActions(person, Boolean(f.dueDate))}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {needsReview.length > 0 && (
            <section aria-label="Needs memory review">
              <h2 className="border-b border-border pb-2 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Review note for a reason
              </h2>
              <div className="divide-y divide-border">
                {needsReview.map((person) => {
                  const pending = person.memory.filter((m) => !m.stale && m.decision === "pending").length;
                  const latest = latestCaptureFor(person);
                  return (
                    <FollowUpItem
                      key={person.id}
                      person={person}
                      badge={pending > 0 ? `${pending} suggestion${pending !== 1 ? "s" : ""} pending` : "Not reviewed yet"}
                      subtext={latest?.capture.note ?? "Open to review what mattered"}
                      showLinkedInBridge
                    />
                  );
                })}
              </div>
            </section>
          )}

          {settled.length > 0 && (
            <details className="border-t border-border pt-4" open={allCaughtUp}>
              <summary className="min-h-11 cursor-pointer py-2 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Sent, replied & no follow-up needed ({settled.length})
              </summary>
              <div className="mt-1 divide-y divide-border">
                {settled.map((person) => {
                  const f = person.followUp ?? EMPTY_FOLLOW_UP;
                  const lastOutcome = f.outcomes.at(-1);
                  const badge = f.status === "replied"
                    ? "Replied"
                    : f.status === "sent"
                      ? "Sent"
                      : "No follow-up needed";
                  return (
                    <FollowUpItem
                      key={person.id}
                      person={person}
                      badge={badge}
                      subtext={lastOutcome?.detail ?? "No follow-up action pending"}
                    />
                  );
                })}
              </div>
            </details>
          )}
        </div>
      )}

      <p className="mt-6 text-xs text-muted-foreground">Reminders show here when you open Nudge, or tap Add to calendar for a device alert</p>
    </Shell>
  );
}
