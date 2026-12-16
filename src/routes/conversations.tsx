import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { ProfileLink, Shell, Wordmark } from "@/components/nudge/ui";
import { useNudge } from "@/lib/nudge/store";
import { connectionLabel, conversationGroups } from "@/lib/nudge/conversation-capture";
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RelationshipList } from '@/components/nudge/relationship-list';
import { FOLLOW_UP_LABELS } from "@/lib/nudge/after-content";

export const Route = createFileRoute("/conversations")({
  validateSearch: (search: Record<string, unknown>): { event?: string } => typeof search["event"] === "string" ? { event: search["event"] } : {},
  head: () => ({ meta: [
    { title: "Conversations — Nudge" },
    { name: "description", content: "Keep people, approved relationship memory and your original encounters together." },
    { property: "og:title", content: "Conversations — Nudge" },
    { property: "og:description", content: "Keep your conversation notes and event context together." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Conversations,
});

function Conversations() {
  const { event: eventId } = Route.useSearch();
  const state = useNudge();
  const { events, activeEventId, hydrated } = state;
  const [view, setView] = useState<"people" | "events">("people");
  if (!hydrated) return <div className="min-h-screen bg-background" />;
  const groups = conversationGroups(events, eventId);
  const filteredEvent = eventId ? events.find((event) => event.id === eventId) : undefined;
  const active = events.find((event) => event.id === activeEventId);
  return <Shell>
    <header className="flex items-center justify-between"><Wordmark /><ProfileLink /></header>
    <h1 className="mt-8 font-display text-3xl">Conversations</h1>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">People and conversations you wanted to remember.</p>
    {!eventId && <div className="mt-5 flex gap-2"><Button variant={view === 'people' ? 'default' : 'outline'} className="min-h-11" onClick={() => setView('people')}>People</Button><Button variant={view === 'events' ? 'default' : 'outline'} className="min-h-11" onClick={() => setView('events')}>By event</Button></div>}
    {!eventId && view === 'people' && <RelationshipList state={state} />}
    {eventId && <div className="mt-3">
      <p className="break-words text-sm text-muted-foreground">{filteredEvent?.name ?? "Event not found"}</p>
      <Link to="/conversations" search={{}} className="inline-flex min-h-11 items-center text-sm font-medium text-primary">View all conversations</Link>
    </div>}
    {(eventId || view === "events") && (groups.length === 0 ? <section className="mt-12 border-t border-border pt-6">
      <h2 className="text-lg font-semibold">No conversations saved yet</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">After a conversation at an event, save a quick note so you can remember what mattered later.</p>
      {active && <Link to="/room/$id" params={{ id: active.id }} className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-primary">Back to Nudge</Link>}
    </section> : <div className="mt-8 space-y-8">
      {groups.map(({ event, conversations }) => <section key={event.id}>
        <h2 className="break-words text-xs font-semibold uppercase leading-relaxed text-primary">{event.name}</h2>
        {(event.dateText || event.date) && <p className="mt-1 text-xs text-muted-foreground">{event.dateText || event.date}</p>}
        <div className="mt-3 divide-y divide-border border-y border-border">
          {conversations.map((capture) => <Link key={capture.id} to="/conversations/$id" params={{ id: capture.id }} className="flex min-h-11 items-center gap-3 py-4">
            <div className="min-w-0 flex-1">
              <h3 className="break-words text-base font-semibold">{capture.name}</h3>
              <p className="mt-1 line-clamp-2 break-words text-sm leading-relaxed text-muted-foreground">{capture.note}</p>
              {connectionLabel(capture.connectionStatus) && <p className="mt-2 text-xs text-muted-foreground">{connectionLabel(capture.connectionStatus)}</p>}
              {capture.followUp && <p className="mt-2 text-xs text-muted-foreground">Follow-up · {FOLLOW_UP_LABELS[capture.followUp.status]}</p>}
            </div>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>)}
        </div>
      </section>)}
    </div>)}
  </Shell>;
}