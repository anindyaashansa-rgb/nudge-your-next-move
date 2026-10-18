import { createFileRoute, Navigate } from "@tanstack/react-router";
import { NoEventSelected } from "@/components/nudge/no-event-selected";
import { selectedEvent } from "@/lib/nudge/active-event";
import { useNudge } from "@/lib/nudge/store";

export const Route = createFileRoute("/room/")({
  head: () => ({ meta: [{ title: "Select your Nudge event — Nudge" }, { name: "description", content: "Choose the event you are attending for your next move." }, { property: "og:title", content: "Select your Nudge event — Nudge" }, { property: "og:description", content: "Choose your event for in-room support." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: RoomEntry,
});
function RoomEntry() {
  const { events, activeEventId, hydrated } = useNudge();
  if (!hydrated) return null;
  const event = selectedEvent(events, activeEventId);
  return event ? <Navigate to="/room/$id" params={{ id: event.id }} /> : <NoEventSelected kind="nudge" />;
}