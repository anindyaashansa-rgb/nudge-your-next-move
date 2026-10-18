import { format, isValid, parse } from "date-fns";
import type { NudgeEvent } from "./types";

export type EventSection = "Today" | "Upcoming" | "Past";

/** Only parse calendar wording, never relative phrases or an inferred agenda. */
export function eventDate(event: NudgeEvent, now = new Date()): Date | undefined {
  const text = (event.dateText || event.date || "").trim();
  if (!text) return undefined;
  if (/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(text)) {
    const value = new Date(text.length === 10 ? `${text}T00:00:00` : text);
    return isValid(value) ? value : undefined;
  }
  const cleaned = text.replace(/^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+/i, "");
  const calendar = cleaned.match(/^(\d{1,2}\s+[A-Za-z]+(?:\s+\d{4})?|[A-Za-z]+\s+\d{1,2}(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2})(?=\s|,|·|$)/)?.[1];
  if (!calendar) return undefined;
  for (const pattern of ["d MMMM yyyy", "d MMM yyyy", "MMMM d, yyyy", "MMM d, yyyy", "MMMM d yyyy", "MMM d yyyy", "d MMMM", "d MMM", "MMMM d", "MMM d", "yyyy-MM-dd"]) {
    const value = parse(calendar, pattern, now);
    if (isValid(value)) {
      const time = text.slice(text.indexOf(calendar) + calendar.length).match(/(?:T|\s|·)(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
      if (time && Number(time[1]) < 24 && Number(time[2]) < 60) {
        let hour = Number(time[1]);
        if (time[3]) hour = hour % 12 + (time[3].toUpperCase() === "PM" ? 12 : 0);
        value.setHours(hour, Number(time[2]));
      }
      return value;
    }
  }
  return undefined;
}

export function eventSection(event: NudgeEvent, now = new Date()): EventSection {
  const date = eventDate(event, now);
  if (!date) return "Upcoming"; // Undated events remain available, never falsely active.
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const eventDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (eventDay.getTime() === day.getTime()) {
    const raw = event.dateText || event.date || "";
    const end = raw.match(/\d{1,2}:\d{2}\s*[–—-]\s*(\d{1,2}):(\d{2})/);
    if (end && Number(end[1]) < 24 && Number(end[2]) < 60) {
      const ends = new Date(eventDay); ends.setHours(Number(end[1]), Number(end[2]));
      if (ends < now) return "Past";
    }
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
  const date = eventDate(event, now);
  const raw = event.dateText || event.date || "";
  if (!date) return raw || "Date not specified";
  const time = raw.match(/(?:T|\s|·)(\d{1,2}:\d{2})(?:\s*(AM|PM))?/i);
  const calendar = format(date, date.getFullYear() === now.getFullYear() ? "d MMM" : "d MMM yyyy");
  return `${calendar}${time ? ` · ${time[1]}${time[2] ? ` ${time[2]}` : ""}` : ""}`;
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
  return JSON.stringify([event.name, event.dateText || event.date, event.venue, event.topic, event.language, event.format, event.sourceText, event.sourceUrl, event.networkingText, event.registrationText].map((value) => value?.trim() || ""));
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