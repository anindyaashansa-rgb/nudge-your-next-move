import { format, isValid, parse } from "date-fns";
import type { NudgeEvent } from "./types";

export type EventTiming = { startDateTime?: string | undefined; endDateTime?: string | undefined };

/** Validate explicit ISO dates without Date's silent calendar rollover. No inferred zone. */
export function machineDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const parts = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})?)?$/);
  if (!parts) return undefined;
  const [, y, m, d, h, min, sec, zone] = parts;
  const calendar = new Date(Number(y), Number(m) - 1, Number(d));
  if (calendar.getFullYear() !== Number(y) || calendar.getMonth() !== Number(m) - 1 || calendar.getDate() !== Number(d)) return undefined;
  if (h && (Number(h) > 23 || Number(min) > 59 || Number(sec ?? 0) > 59)) return undefined;
  if (zone && zone !== "Z" && (Number(zone.slice(1, 3)) > 23 || Number(zone.slice(4)) > 59)) return undefined;
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return isValid(date) ? date : undefined;
}

/** Parse only complete, unambiguous calendar wording, including a supplied year. */
export function timingFromText(raw?: string): EventTiming {
  const text = raw?.trim().replace(/^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+/i, "") ?? "";
  if (machineDate(text)) return { startDateTime: text };
  const match = text.match(/^(\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]+\s+\d{4}|[A-Za-z]+\s+\d{1,2},?\s+\d{4})(.*)$/);
  if (!match?.[1] || match[2] === undefined) return {};
  let day: string | undefined;
  for (const pattern of ["yyyy-MM-dd", "d MMMM yyyy", "d MMM yyyy", "MMMM d, yyyy", "MMM d, yyyy", "MMMM d yyyy", "MMM d yyyy"]) {
    const value = parse(match[1], pattern, new Date(2000, 0, 1));
    if (isValid(value)) { day = format(value, "yyyy-MM-dd"); break; }
  }
  if (!day) return {};
  const rest = match[2].trim();
  if (!rest) return { startDateTime: day };
  const times = rest.match(/^(?:[,·]|at|T)?\s*(\d{1,2}):(\d{2})(?:\s*[–—-]\s*(\d{1,2}):(\d{2}))?\s*(Z|[+-]\d{2}:\d{2})?$/i);
  if (!times?.[1] || !times[2]) return {}; // Unsupported wording remains unknown rather than partially guessing.
  const zone = times[5] ?? "";
  const startDateTime = `${day}T${times[1].padStart(2, "0")}:${times[2]}${zone}`;
  if (!machineDate(startDateTime)) return { startDateTime: day };
  const endDateTime = times[3] ? `${day}T${times[3].padStart(2, "0")}:${times[4]}${zone}` : undefined;
  // An earlier clock time needs an explicit next-day date; never infer an overnight duration.
  return { startDateTime, ...(endDateTime && machineDate(endDateTime) && endDateTime > startDateTime ? { endDateTime } : {}) };
}

export function migrateEventTiming(event: NudgeEvent): NudgeEvent {
  if (event.timingVersion === 1 || event.startDateTime !== undefined || event.endDateTime !== undefined) return event;
  const timing = timingFromText(event.dateText || event.date);
  return { ...event, ...timing, timingVersion: 1 };
}

/** Calendar day in an explicitly supplied offset; otherwise retain local calendar semantics. */
export function eventCalendarDay(value: string, now: Date): string {
  const offset = value.match(/(Z|[+-]\d{2}:\d{2})$/)?.[1];
  if (!offset) return format(now, "yyyy-MM-dd");
  const minutes = offset === "Z" ? 0 : (Number(offset.slice(1, 3)) * 60 + Number(offset.slice(4))) * (offset[0] === "-" ? -1 : 1);
  return new Date(now.getTime() + minutes * 60000).toISOString().slice(0, 10);
}