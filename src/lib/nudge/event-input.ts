import { z } from "zod";
import { timingFromText } from "./event-timing";

export const eventFactsSchema = z.object({
  name: z.string().nullable(),
  dateText: z.string().nullable(),
  startDateTime: z.string().nullable().optional(),
  endDateTime: z.string().nullable().optional(),
  timingEvidence: z.string().nullable().optional(),
  venue: z.string().nullable(),
  topic: z.string().nullable(),
  language: z.string().nullable(),
  format: z.string().nullable(),
  languageEvidence: z.string().nullable(),
  formatEvidence: z.string().nullable(),
  networkingText: z.string().nullable().optional(),
  networkingEvidence: z.string().nullable().optional(),
  registrationText: z.string().nullable().optional(),
  registrationEvidence: z.string().nullable().optional(),
}).strict();

const EXTRACTION_KEYS = ["name", "dateText", "startDateTime", "endDateTime", "timingEvidence", "venue", "topic", "language", "format", "languageEvidence", "formatEvidence", "networkingText", "networkingEvidence", "registrationText", "registrationEvidence"];
export const eventExtractionSchema = {
  type: "object",
  properties: Object.fromEntries(EXTRACTION_KEYS.map((key) => [key, { type: ["string", "null"] }])),
  required: EXTRACTION_KEYS,
  additionalProperties: false,
};

export type EventFacts = {
  name: string;
  dateText: string;
  venue: string;
  topic: string;
  language: string;
  format: string;
  networkingText: string;
  registrationText: string;
  startDateTime?: string | undefined;
  endDateTime?: string | undefined;
};

export const EMPTY_EVENT: EventFacts = { name: "", dateText: "", venue: "", topic: "", language: "", format: "", networkingText: "", registrationText: "" };
export const EVENT_FIELDS: { key: keyof EventFacts; label: string }[] = [
  { key: "name", label: "Event title" },
  { key: "dateText", label: "Date/time" },
  { key: "venue", label: "Venue/city" },
  { key: "topic", label: "Main topic(s)" },
  { key: "language", label: "Event language" },
  { key: "networkingText", label: "Networking from" },
  { key: "registrationText", label: "Registration" },
];

export const SAMPLE_EVENT: EventFacts = { ...EMPTY_EVENT, name: "Product & AI Community Night", venue: "Sample community space", topic: "Product and AI", format: "Short talks and networking" };

export function eventSource(text: string) {
  const urls = text.match(/https?:\/\/[^\s<>]+/gi) ?? [];
  return { sourceUrl: urls[0], details: text.replace(/https?:\/\/[^\s<>]+/gi, "").trim() };
}

export function normalizeEventFacts(value: unknown, sourceText?: string): EventFacts {
  const parsed = eventFactsSchema.parse(value);
  const facts: EventFacts = { ...EMPTY_EVENT, startDateTime: undefined, endDateTime: undefined };
  for (const { key } of EVENT_FIELDS) facts[key] = parsed[key]?.trim() ?? "";
  facts.format = parsed.format?.trim() ?? "";
  const evidenceKeys = { language: "languageEvidence", format: "formatEvidence", networkingText: "networkingEvidence", registrationText: "registrationEvidence" } as const;
  for (const key of ["language", "format", "networkingText", "registrationText"] as const) {
    const evidence = parsed[evidenceKeys[key]]?.trim();
    if (!evidence || (sourceText !== undefined && !sourceText.toLowerCase().includes(evidence.toLowerCase()))) facts[key] = "";
  }
  const evidence = parsed.timingEvidence?.trim();
  if (evidence && (sourceText === undefined || sourceText.includes(evidence))) {
    const supported = timingFromText(evidence);
    // Proposals are never trusted merely because they look like ISO. Require literal date evidence.
    if (parsed.startDateTime === supported.startDateTime && supported.startDateTime) {
      facts.startDateTime = supported.startDateTime;
      if (parsed.endDateTime === supported.endDateTime && supported.endDateTime) facts.endDateTime = supported.endDateTime;
    }
  }
  // A literal source-backed dateText is also evidence, never an AI-invented full date.
  if (!facts.startDateTime && facts.dateText && (sourceText === undefined || sourceText.includes(facts.dateText))) {
    Object.assign(facts, timingFromText(facts.dateText));
  }
  return facts;
}

export function topicChips(topic: string): string[] {
  return [...new Set(topic.split(/[,;\n|]+/).map((item) => item.trim()).filter(Boolean))].slice(0, 3);
}

export function applyEventOverrides(extracted: EventFacts, overrides: Partial<EventFacts>): EventFacts {
  const result = { ...extracted, ...overrides };
  return overrides.dateText !== undefined ? { ...result, startDateTime: undefined, endDateTime: undefined, ...timingFromText(overrides.dateText) } : result;
}

export function confirmedEvent(facts: EventFacts, source: { sourceText?: string | undefined; sourceUrl?: string | undefined; isSample?: boolean }) {
  const name = facts.name.trim();
  if (!name) return undefined;
  return {
    name,
    type: "Other",
    dateText: facts.dateText.trim() || undefined,
    ...(Object.prototype.hasOwnProperty.call(facts, "startDateTime") ? { startDateTime: facts.startDateTime, endDateTime: facts.endDateTime } : timingFromText(facts.dateText)),
    timingVersion: 1 as const,
    venue: facts.venue.trim() || undefined,
    topic: facts.topic.trim() || undefined,
    language: facts.language.trim() || undefined,
    format: facts.format.trim() || undefined,
    networkingText: facts.networkingText.trim() || undefined,
    registrationText: facts.registrationText.trim() || undefined,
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

/**
 * Strictly literal local fallback when cloud AI extraction is unconfigured or unreachable.
 * Pulls only explicitly labeled lines from pasted text and never guesses or invents missing facts.
 */
export function localExtractEventFacts(rawText: string): EventFacts {
  const facts: EventFacts = { ...EMPTY_EVENT };
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s•*-]+/, "").trim())
    .filter((line) => line.length > 0 && !/^https?:\/\/\S+$/i.test(line));

  const metadataLineIndexes = new Set<number>();
  const patterns: { key: keyof EventFacts; regex: RegExp }[] = [
    { key: "name", regex: /^(?:event(?:\s+title|\s+name)?|title)\s*:\s*(.+)$/i },
    { key: "dateText", regex: /^(?:when|date(?:\s*(?:&|\/|and)\s*time)?)\s*:\s*(.+)$/i },
    { key: "venue", regex: /^(?:where|venue|location|address)\s*:\s*(.+)$/i },
    { key: "topic", regex: /^(?:topics?|theme)\s*:\s*(.+)$/i },
    { key: "language", regex: /^(?:event\s+language|language)\s*:\s*(.+)$/i },
    { key: "networkingText", regex: /^networking(?:\s+from)?\s*:\s*(.+)$/i },
    { key: "registrationText", regex: /^(?:registration|check-in|doors\s+open)\s*:\s*(.+)$/i },
  ];

  lines.forEach((line, idx) => {
    for (const { key, regex } of patterns) {
      const match = regex.exec(line);
      if (match?.[1]) {
        metadataLineIndexes.add(idx);
        if (!facts[key]) facts[key] = match[1].trim().slice(0, 300);
        return;
      }
    }
  });

  if (!facts.dateText) {
    const datedIdx = lines.findIndex(
      (line, idx) => !metadataLineIndexes.has(idx) && line.length <= 120 && Boolean(timingFromText(line).startDateTime),
    );
    if (datedIdx >= 0 && lines[datedIdx]) {
      metadataLineIndexes.add(datedIdx);
      facts.dateText = lines[datedIdx].slice(0, 300);
    }
  }

  if (!facts.name) {
    const titleIdx = lines.findIndex((line, idx) => !metadataLineIndexes.has(idx) && line.length <= 140);
    if (titleIdx >= 0 && lines[titleIdx]) {
      facts.name = lines[titleIdx].slice(0, 300);
    }
  }

  if (facts.dateText) {
    Object.assign(facts, timingFromText(facts.dateText));
  }

  return facts;
}