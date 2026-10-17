import { z } from "zod";

export const eventFactsSchema = z.object({
  name: z.string().nullable(),
  dateText: z.string().nullable(),
  venue: z.string().nullable(),
  topic: z.string().nullable(),
  language: z.string().nullable(),
  format: z.string().nullable(),
  languageEvidence: z.string().nullable(),
  formatEvidence: z.string().nullable(),
}).strict();

export type EventFacts = {
  name: string;
  dateText: string;
  venue: string;
  topic: string;
  language: string;
  format: string;
};

export const EMPTY_EVENT: EventFacts = { name: "", dateText: "", venue: "", topic: "", language: "", format: "" };
export const EVENT_FIELDS: { key: keyof EventFacts; label: string }[] = [
  { key: "name", label: "Event title" },
  { key: "dateText", label: "Date/time" },
  { key: "venue", label: "Venue/city" },
  { key: "topic", label: "Main topic(s)" },
  { key: "language", label: "Event language" },
  { key: "format", label: "Event format" },
];

export const SAMPLE_EVENT: EventFacts = { ...EMPTY_EVENT, name: "Product & AI Community Night", venue: "Sample community space", topic: "Product and AI", format: "Short talks and networking" };

export function eventSource(text: string) {
  const urls = text.match(/https?:\/\/[^\s<>]+/gi) ?? [];
  return { sourceUrl: urls[0], details: text.replace(/https?:\/\/[^\s<>]+/gi, "").trim() };
}

export function normalizeEventFacts(value: unknown, sourceText?: string): EventFacts {
  const parsed = eventFactsSchema.parse(value);
  const facts = { ...EMPTY_EVENT };
  for (const { key } of EVENT_FIELDS) facts[key] = parsed[key]?.trim() ?? "";
  for (const key of ["language", "format"] as const) {
    const evidence = parsed[key === "language" ? "languageEvidence" : "formatEvidence"]?.trim();
    if (!evidence || (sourceText !== undefined && !sourceText.toLowerCase().includes(evidence.toLowerCase()))) facts[key] = "";
  }
  return facts;
}

export function confirmedEvent(facts: EventFacts, source: { sourceText?: string | undefined; sourceUrl?: string | undefined; isSample?: boolean }) {
  const name = facts.name.trim();
  if (!name) return undefined;
  return {
    name,
    type: "Other",
    dateText: facts.dateText.trim() || undefined,
    venue: facts.venue.trim() || undefined,
    topic: facts.topic.trim() || undefined,
    language: facts.language.trim() || undefined,
    format: facts.format.trim() || undefined,
    confirmed: true as const,
    ...source,
  };
}

export function screenshotError(file: { type: string; size: number }) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return "Choose a PNG, JPG, or WebP screenshot.";
  if (file.size === 0) return "This image is empty. Choose another screenshot.";
  if (file.size > 5 * 1024 * 1024) return "Choose a screenshot smaller than 5 MB.";
  return null;
}