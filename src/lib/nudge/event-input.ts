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

export function isSafePublicHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port !== "" && parsed.port !== "80" && parsed.port !== "443") return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes(".") || host.startsWith("[") || host.endsWith(".")) return null;
    if (
      host === "localhost" ||
      host === "metadata.goog" ||
      host.endsWith(".metadata.goog") ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.endsWith(".arpa") ||
      host.endsWith(".onion")
    ) {
      return null;
    }
    // Reject bare IPv4 / numeric / hex IP literals so requests only go to public domain names
    if (/^(?:\d+\.){3}\d+$/.test(host) || /^(?:0x[0-9a-f]+|\d+)$/i.test(host)) {
      return null;
    }
    const labels = host.split(".");
    const tld = labels.at(-1) ?? "";
    if (!/^[a-z]{2,24}$/.test(tld)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, ", ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    });
}

function collectJsonLdEvents(node: unknown, out: Record<string, unknown>[]): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdEvents(item, out);
    return;
  }
  const obj = node as Record<string, unknown>;
  const rawType = obj["@type"];
  const types = Array.isArray(rawType) ? rawType : typeof rawType === "string" ? [rawType] : [];
  if (types.some((t) => typeof t === "string" && /event$/i.test(t))) {
    out.push(obj);
  }
  if (obj["@graph"]) collectJsonLdEvents(obj["@graph"], out);
}

function formatLocationFromJsonLd(loc: unknown): string {
  if (!loc) return "";
  if (typeof loc === "string") return loc.trim();
  if (Array.isArray(loc)) return loc.map(formatLocationFromJsonLd).filter(Boolean).join(", ");
  if (typeof loc === "object") {
    const o = loc as Record<string, unknown>;
    const name = typeof o["name"] === "string" ? o["name"].trim() : "";
    const addr = o["address"];
    let addrStr = "";
    if (typeof addr === "string") addrStr = addr.trim();
    else if (addr && typeof addr === "object") {
      const a = addr as Record<string, unknown>;
      addrStr = [a["streetAddress"], a["addressLocality"], a["addressCountry"]]
        .filter((v): v is string => typeof v === "string" && Boolean(v.trim()))
        .map((v) => v.trim())
        .join(", ");
    }
    return [name, addrStr].filter(Boolean).join(", ");
  }
  return "";
}

export function extractReadableTextFromEventHtml(html: string): string {
  if (!html || typeof html !== "string") return "";
  const lines: string[] = [];

  // 1. Extract structured JSON-LD Event blocks (used by Luma, Eventbrite, Meetup, Splash)
  const ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch: RegExpExecArray | null;
  const ldEvents: Record<string, unknown>[] = [];
  while ((ldMatch = ldRegex.exec(html)) !== null) {
    try {
      const rawJson = decodeHtmlEntities((ldMatch[1] ?? "").trim());
      if (rawJson) collectJsonLdEvents(JSON.parse(rawJson), ldEvents);
    } catch {
      /* ignore malformed json-ld */
    }
  }
  const ev = ldEvents[0];
  if (ev) {
    if (typeof ev["name"] === "string" && ev["name"].trim()) {
      lines.push(`Title: ${decodeHtmlEntities(ev["name"].trim())}`);
    }
    const start = typeof ev["startDate"] === "string" ? ev["startDate"].trim() : "";
    const end = typeof ev["endDate"] === "string" ? ev["endDate"].trim() : "";
    if (start) {
      lines.push(`When: ${end ? `${start} to ${end}` : start}`);
    }
    const where = formatLocationFromJsonLd(ev["location"]);
    if (where) {
      lines.push(`Where: ${decodeHtmlEntities(where)}`);
    }
    if (typeof ev["description"] === "string" && ev["description"].trim()) {
      lines.push(decodeHtmlEntities(ev["description"].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()));
    }
  }

  // 2. Extract OpenGraph / meta title & description
  const metaTag = (pattern: RegExp): string => {
    const m = pattern.exec(html);
    return m?.[1] ? decodeHtmlEntities(m[1].trim()) : "";
  };
  const ogTitle =
    metaTag(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    metaTag(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i) ||
    metaTag(/<title[^>]*>([^<]+)<\/title>/i);
  const ogDesc =
    metaTag(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
    metaTag(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i) ||
    metaTag(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);

  if (ogTitle && !lines.some((l) => l.startsWith("Title:"))) {
    const cleanedTitle = ogTitle.replace(/\s*[|·-]\s*(?:Luma|lu\.ma|Eventbrite|Meetup).*$/i, "").trim();
    if (cleanedTitle) lines.push(`Title: ${cleanedTitle}`);
  }
  if (ogDesc) lines.push(ogDesc);

  // 3. Extract clean visible body text (speakers, agenda, times)
  const bodyHtml = html
    .replace(/<head[\s\S]*?<\/head>/gi, " ")
    .replace(/<(?:script|style|noscript|svg|nav|footer)[\s\S]*?<\/(?:script|style|noscript|svg|nav|footer)>/gi, " ")
    .replace(/<(?:br|p|div|li|h[1-6]|section|article|tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const bodyLines = decodeHtmlEntities(bodyHtml)
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 4 && !/^(?:cookie|accept all|sign in|log in|javascript is required|enable javascript)/i.test(l));

  const combined = [...lines, ...bodyLines.slice(0, 120)].join("\n").slice(0, 6000).trim();
  return combined.length >= 20 ? combined : "";
}