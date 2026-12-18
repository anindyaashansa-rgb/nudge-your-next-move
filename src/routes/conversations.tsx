import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { PrimaryButton, ProfileLink, Shell, Wordmark } from "@/components/nudge/ui";
import { useNudge } from "@/lib/nudge/store";
import { connectionLabel, conversationGroups } from "@/lib/nudge/conversation-capture";
import { Button } from "@/components/ui/button";
import { RelationshipList } from "@/components/nudge/relationship-list";
import { RelationshipCapture } from "@/components/nudge/relationship-capture";
import { FOLLOW_UP_LABELS } from "@/lib/nudge/after-content";

export const Route = createFileRoute("/conversations")({
  validateSearch: (search: Record<string, unknown>): { event?: string; record?: string } => ({
    ...(typeof search["event"] === "string" ? { event: search["event"] } : {}),
    ...(typeof search["record"] === "string" ? { record: search["record"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "People — Nudge" },
      { name: "description", content: "Keep people, approved relationship memory and your original encounters together." },
      { property: "og:title", content: "People — Nudge" },
      { property: "og:description", content: "Keep people you met, what mattered, and who to follow up with together." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Conversations,
});

function Conversations() {
  const { event: eventId, record } = Route.useSearch();
  const navigate = useNavigate();
  const state = useNudge();
  const { events, activeEventId, hydrated } = state;
  const [view, setView] = useState<"people" | "events">("people");
  const [recording, setRecording] = useState(record === "1");
  if (!hydrated) return <div className="min-h-screen bg-background" />;

  const groups = conversationGroups(events, eventId);
  const filteredEvent = eventId ? events.find((event) => event.id === eventId) : undefined;
  const active = events.find((event) => event.id === activeEventId);
  const hasAnyRecords = (state.people?.length ?? 0) > 0 || groups.length > 0;

  return (
    <Shell>
      <header className="flex items-center justify-between">
        <Wordmark />
        <ProfileLink />
      </header>
      <h1 className="mt-8 font-display text-3xl">People</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        People you’ve met, what mattered, and who to follow up with.
      </p>

      {eventId && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3.5 py-2.5 text-xs">
          <div className="min-w-0">
            <span className="text-muted-foreground">Event · </span>
            <span className="font-semibold text-foreground">{filteredEvent?.name ?? "Event not found"}</span>
          </div>
          <div className="flex items-center gap-3 font-medium text-primary">
            {filteredEvent && (
              <>
                <Link to="/prep/$id" params={{ id: filteredEvent.id }} className="hover:underline">
                  Prep
                </Link>
                <Link to="/room/$id" params={{ id: filteredEvent.id }} className="hover:underline">
                  Coach
                </Link>
              </>
            )}
            <Link to="/conversations" search={{}} onClick={() => setRecording(false)} className="text-muted-foreground hover:text-foreground">
              All people
            </Link>
          </div>
        </div>
      )}

      {!recording && (
        <PrimaryButton
          className="mt-5 flex min-h-11 items-center justify-center gap-2 py-3.5 text-sm"
          onClick={() => setRecording(true)}
        >
          <Plus className="h-4 w-4" />
          {filteredEvent ? `Record a conversation from ${filteredEvent.name}` : "Record a conversation"}
        </PrimaryButton>
      )}

      {recording && (
        <RelationshipCapture
          key={eventId ?? "all"}
          state={state}
          defaultEventId={eventId}
          isDemo={state.isDemo}
          onDone={(savedPersonId) => {
            setRecording(false);
            if (savedPersonId) void navigate({ to: "/people/$id", params: { id: savedPersonId } });
            else if (record === "1") void navigate({ to: "/conversations", search: eventId ? { event: eventId } : {} });
          }}
        />
      )}

      {!recording && (
        <>
          {!eventId && hasAnyRecords && (
            <div className="mt-5 flex gap-2">
              <Button variant={view === "people" ? "default" : "outline"} className="min-h-11" onClick={() => setView("people")}>
                All people
              </Button>
              <Button variant={view === "events" ? "default" : "outline"} className="min-h-11" onClick={() => setView("events")}>
                By event
              </Button>
            </div>
          )}

          {!eventId && view === "people" && <RelationshipList state={state} isDemo={state.isDemo} />}

          {(eventId || view === "events") &&
            (groups.length === 0 ? (
              <section className="mt-6 rounded-3xl border border-border bg-card p-5 shadow-soft">
                <h2 className="text-base font-semibold">No event conversations saved yet</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  When you attach an event to a conversation, you’ll be able to browse everyone you met at that event here.
                </p>
                {active && (
                  <Link to="/room/$id" params={{ id: active.id }} className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-primary">
                    Back to Coach
                  </Link>
                )}
              </section>
            ) : (
              <div className="mt-6 space-y-7">
                {groups.map(({ event, conversations }) => (
                  <section key={event.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="break-words text-xs font-semibold uppercase leading-relaxed text-primary">{event.name}</h2>
                      {!eventId && (
                        <div className="flex items-center gap-3 text-xs font-medium text-primary">
                          <Link to="/prep/$id" params={{ id: event.id }} className="hover:underline">Prep</Link>
                          <Link to="/room/$id" params={{ id: event.id }} className="hover:underline">Coach</Link>
                        </div>
                      )}
                    </div>
                    {(event.dateText || event.date) && (
                      <p className="mt-1 text-xs text-muted-foreground">{event.dateText || event.date}</p>
                    )}
                    <div className="mt-3 divide-y divide-border border-y border-border">
                      {conversations.map((capture) => {
                        const targetPerson = capture.personId
                          ? state.people?.find((p) => p.id === capture.personId)
                          : undefined;
                        const subtitle = targetPerson ? [targetPerson.role, targetPerson.company].filter(Boolean).join(" · ") : "";
                        return (
                          <Link
                            key={capture.id}
                            to={capture.personId ? "/people/$id" : "/conversations/$id"}
                            params={{ id: capture.personId ?? capture.id }}
                            className="flex min-h-11 items-center gap-3 py-4 focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            <div className="min-w-0 flex-1">
                              <h3 className="break-words text-base font-semibold">{capture.name}</h3>
                              {subtitle && <p className="mt-0.5 break-words text-xs font-medium text-foreground/80">{subtitle}</p>}
                              <p className="mt-1 line-clamp-2 break-words text-sm leading-relaxed text-muted-foreground">{capture.note}</p>
                              {connectionLabel(capture.connectionStatus) && (
                                <p className="mt-2 text-xs text-muted-foreground">{connectionLabel(capture.connectionStatus)}</p>
                              )}
                              {capture.followUp && (
                                <p className="mt-2 text-xs text-muted-foreground">
                                  Follow-up · {FOLLOW_UP_LABELS[capture.followUp.status]}
                                </p>
                              )}
                            </div>
                            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ))}
        </>
      )}
    </Shell>
  );
}
