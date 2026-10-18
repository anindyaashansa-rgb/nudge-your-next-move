import { createFileRoute, Navigate } from "@tanstack/react-router";
import { NoEventSelected } from "@/components/nudge/no-event-selected";
import { selectedEvent } from "@/lib/nudge/active-event";
import { useNudge } from "@/lib/nudge/store";

export const Route = createFileRoute("/prep/")({
  head: () => ({ meta: [{ title: "Select your prep event — Nudge" }, { name: "description", content: "Choose your event to view or prepare for it." }, { property: "og:title", content: "Select your prep event — Nudge" }, { property: "og:description", content: "Choose an event for your quick preparation." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PrepEntry,
});
function PrepEntry() {
  const { events, activeEventId, hydrated } = useNudge();
  if (!hydrated) return null;
  const event = selectedEvent(events, activeEventId);
  return event ? <Navigate to="/prep/$id" params={{ id: event.id }} /> : <NoEventSelected kind="prep" />;
}