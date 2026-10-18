import type { NudgeEvent } from "./types";

export function selectedEvent(events: NudgeEvent[], activeEventId: string | null) {
  return events.find((event) => event.id === activeEventId);
}