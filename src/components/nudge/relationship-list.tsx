import { Link } from "@tanstack/react-router";
import { ChevronRight, Search } from "lucide-react";
import { useState } from "react";
import type { NudgeState } from "@/lib/nudge/types";
import { relationshipCaptures } from "@/lib/nudge/relationship-memory";
import { dueFollowUp, localToday, openCommitmentsForPerson, personFollowUpSummary } from "@/lib/nudge/relationship-follow-up";
import { connectionLabel } from "@/lib/nudge/conversation-capture";

export function RelationshipList({ state, isDemo = false }: { state: NudgeState; isDemo?: boolean | undefined }) {
  const [query, setQuery] = useState("");
  const [noticeDismissed, setNoticeDismissed] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem("nudge.backupNoticeDismissed") === "1";
    } catch {
      return false;
    }
  });
  const captures = relationshipCaptures(state);
  const allPeople = [...(state.people ?? [])].sort(
    (a, b) =>
      Math.max(0, ...captures.filter((x) => x.capture.personId === b.id).map((x) => x.capture.capturedAt)) -
      Math.max(0, ...captures.filter((x) => x.capture.personId === a.id).map((x) => x.capture.capturedAt)),
  );
  const today = localToday();
  const attentionItems = allPeople
    .map((person) => {
      const due = dueFollowUp(person, today);
      const pending = person.memory.filter((m) => !m.stale && m.decision === "pending").length;
      const openCommitments = openCommitmentsForPerson(state, person).length;
      return { person, due, pending, openCommitments };
    })
    .filter((item) => item.due || item.pending > 0 || item.openCommitments > 0);
  const hasFollowUpAttention = attentionItems.some((item) => item.due || item.openCommitments > 0);

  const people = allPeople.filter((p) => {
    const q = query.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.role ?? "").toLowerCase().includes(q) ||
      (p.company ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <section className="mt-5">
      {!query.trim() && attentionItems.length > 0 && (
        <section aria-label="Needs attention" className="mb-6 rounded-2xl border border-primary/25 bg-primary/[0.06] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">Needs attention</h2>
            {hasFollowUpAttention && (
              <Link to="/follow-ups" className="text-xs font-medium text-primary hover:underline">
                Open Follow-ups →
              </Link>
            )}
          </div>
          <div className="mt-2 divide-y divide-border/70">
            {attentionItems.map(({ person, due, pending, openCommitments }) => {
              const bits = [
                due ? `Follow-up due · ${person.followUp?.dueDate}` : "",
                openCommitments > 0 ? `${openCommitments} open commitment${openCommitments !== 1 ? "s" : ""}` : "",
                pending > 0 ? `${pending} suggestion${pending !== 1 ? "s" : ""} to review` : "",
              ].filter(Boolean);
              return (
                <Link
                  key={`att-${person.id}`}
                  to="/people/$id"
                  params={{ id: person.id }}
                  className="flex min-h-11 items-center justify-between gap-3 py-2.5 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold">{person.name}</p>
                    <p className="mt-0.5 text-xs text-primary">{bits.join(" · ")}</p>
                  </div>
                  <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-primary" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {allPeople.length >= 2 && (
        <label className="mb-2 flex items-center gap-3 border-b border-input py-3">
          <Search aria-hidden className="h-4 w-4 text-muted-foreground" />
          <input
            aria-label="Find a person"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find by name, role, or company"
            className="min-w-0 flex-1 bg-transparent text-base outline-none"
          />
        </label>
      )}

      {!people.length && (
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h2 className="text-base font-semibold">{query ? "No matching people" : "No people saved yet"}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {query
              ? "Try a different name, role, or company."
              : "Tap Record a conversation above to jot down who you met and what mattered."}
          </p>
        </div>
      )}

      <div className="divide-y divide-border">
        {people.map((person) => {
          const notes = captures.filter((x) => x.capture.personId === person.id).sort((a, b) => b.capture.capturedAt - a.capture.capturedAt);
          const latest = notes[0];
          const pending = person.memory.filter((m) => !m.stale && m.decision === "pending").length;
          const conn = latest ? connectionLabel(latest.capture.connectionStatus) : null;
          const subtitle = [person.role, person.company].filter(Boolean).join(" · ");
          const followUpText = personFollowUpSummary(person, today);
          const isDue = dueFollowUp(person, today);
          return (
            <Link
              key={person.id}
              to="/people/$id"
              params={{ id: person.id }}
              className="flex min-h-11 items-center gap-3 py-5 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-lg font-semibold">{person.name}</h2>
                {subtitle && <p className="mt-0.5 break-words text-xs font-medium text-foreground/80">{subtitle}</p>}
                <p className="mt-1.5 line-clamp-2 break-words text-sm text-muted-foreground">
                  {latest?.capture.note ?? "No interactions recorded"}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {notes.length} interaction{notes.length !== 1 ? "s" : ""}
                  {latest ? ` · ${latest.event?.name ?? "Outside an event"} · ${new Date(latest.capture.capturedAt).toLocaleDateString()}` : ""}
                  {conn ? ` · ${conn}` : ""}
                </p>
                {pending > 0 && (
                  <p className="mt-1 text-xs text-primary">
                    {pending} suggestion{pending !== 1 ? "s" : ""} to review
                  </p>
                )}
                {followUpText && (
                  <p className={`mt-1 text-xs ${isDue ? "font-semibold text-primary" : "text-muted-foreground"}`}>
                    {followUpText}
                  </p>
                )}
              </div>
              <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          );
        })}
      </div>

      {!isDemo && allPeople.length > 0 && !noticeDismissed && !query.trim() && (
        <aside
          aria-label="Device storage reassurance"
          className="mt-5 rounded-2xl border border-border bg-card p-4 text-xs leading-relaxed text-muted-foreground"
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-semibold text-foreground">Saved automatically on this device</p>
            <button
              type="button"
              onClick={() => {
                setNoticeDismissed(true);
                try {
                  localStorage.setItem("nudge.backupNoticeDismissed", "1");
                } catch {
                  /* ignore */
                }
              }}
              className="font-medium text-muted-foreground hover:text-foreground"
            >
              Got it
            </button>
          </div>
          <p className="mt-1">
            Nudge remembers your people and notes next time you open this browser, with no account needed.{" "}
            <Link to="/profile" className="font-medium text-primary hover:underline">
              Export a backup anytime in Profile →
            </Link>
          </p>
        </aside>
      )}

      <p className="mt-5 text-xs text-muted-foreground">Saved automatically on this device</p>
    </section>
  );
}
