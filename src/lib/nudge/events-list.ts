import { format } from "date-fns";
import type { NudgeEvent } from "./types";
import { eventCalendarDay, machineDate } from "./event-timing";

export type EventSection = "Today" | "Upcoming" | "Past";

/** Display wording never participates in state classification. */
export function eventDate(event: NudgeEvent, _now = new Date()): Date | undefined {
  return machineDate(event.startDateTime);
}

export function eventSection(event: NudgeEvent, now = new Date()): EventSection {
  const date = eventDate(event, now);
  if (!date) return "Upcoming"; // Undated events remain available, never falsely active.
  const start = event.startDateTime;
  if (!start) return "Upcoming";
  const day = eventCalendarDay(start, now);
  const eventDay = start.slice(0, 10);
  if (eventDay === day) {
    const end = event.endDateTime?.includes("T") ? machineDate(event.endDateTime) : undefined;
    if (end && end <= now) return "Past";
    return "Today";
  }
  return eventDay < day ? "Past" : "Upcoming";
}

export function eventGroups(events: NudgeEvent[], now = new Date()) {
  return (["Today", "Upcoming", "Past"] as const).map((label) => ({ label,
    events: events.filter((event) => eventSection(event, now) === label).sort((a, b) => {
      const left = eventDate(a, now)?.getTime(); const right = eventDate(b, now)?.getTime();
      if (left === undefined) return right === undefined ? b.createdAt - a.createdAt : 1;
      if (right === undefined) return -1;
      return label === "Past" ? right - left : left - right;
    }),
  })).filter((group) => group.events.length > 0);
}

export function eventAction(event: NudgeEvent, now = new Date()) {
  const section = eventSection(event, now);
  if (section === "Past") return event.conversations?.length
    ? { label: "View conversations", destination: "conversations" as const }
    : { label: "View event", destination: "details" as const };
  if (section === "Today") return { label: "Help me with my next move", destination: "room" as const };
  return { label: event.prep ? "View prep" : "Prepare for this event", destination: "prep" as const };
}

export function eventDateLabel(event: NudgeEvent, now = new Date()) {
  const start = event.startDateTime;
  const date = start && machineDate(start) ? machineDate(start.slice(0, 10)) : undefined;
  const raw = event.dateText || event.date || "";
  if (!date) return raw || "Date not specified";
  const time = start?.match(/T(\d{2}:\d{2})/);
  const calendar = format(date, date.getFullYear() === now.getFullYear() ? "d MMM" : "d MMM yyyy");
  return `${calendar}${time ? ` · ${time[1]}` : ""}`;
}

export function shortVenue(venue?: string) {
  return venue?.split(/\s*[·|\n]\s*|,\s*/)[0]?.trim() || undefined;
}

export function explicitGoal(event: NudgeEvent) {
  const goal = event.eventGoal?.trim();
  return goal && !["be curious", "use my usual goal", "other"].includes(goal.toLowerCase()) ? goal : undefined;
}

export function duplicateKey(event: Partial<NudgeEvent>) {
  if (!(event.confirmed || event.isSample) || !(event.dateText || event.date)) return undefined;
  return JSON.stringify([event.name, event.dateText || event.date, event.startDateTime, event.endDateTime, event.venue, event.topic, event.language, event.format, event.sourceText, event.sourceUrl, event.networkingText, event.registrationText].map((value) => value?.trim() || ""));
}

/** Merge only exact confirmed copies; never deduplicate by title alone or discard notes. */
export function cleanEventCopies(events: NudgeEvent[]) {
  const keys = new Map<string, NudgeEvent>();
  const result: NudgeEvent[] = [];
  const aliases = new Map<string, string>();
  for (const event of events) {
    const key = duplicateKey(event);
    const existing = key ? keys.get(key) : undefined;
    if (!existing) { const copy = { ...event }; result.push(copy); if (key) keys.set(key, copy); continue; }
    aliases.set(event.id, existing.id);
    if (!existing.prep && event.prep) existing.prep = event.prep;
    existing.eventGoal ??= event.eventGoal;
    existing.steps = Math.max(existing.steps, event.steps);
    const notes = new Map((existing.conversations ?? []).map((note) => [note.id, note]));
    for (const note of event.conversations ?? []) if (!notes.has(note.id)) notes.set(note.id, { ...note, eventId: existing.id });
    if (notes.size) existing.conversations = [...notes.values()];
  }
  return { events: result, aliases };
}