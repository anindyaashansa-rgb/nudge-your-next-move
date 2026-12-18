import type { ConnectionStatus, NudgeState, Person, RelationshipFollowUp } from "./types";
import { currentMemory, relationshipCaptures } from "./relationship-memory";

export const EMPTY_FOLLOW_UP: RelationshipFollowUp = {
  dueDate: null,
  status: "not_decided",
  draft: "",
  reasonId: null,
  outcomes: [],
};

export const RELATIONSHIP_FOLLOW_UP_LABELS: Record<RelationshipFollowUp["status"], string> = {
  not_decided: "Not decided yet",
  later: "Follow-up planned",
  draft_ready: "Draft ready",
  no_follow_up: "No follow-up needed",
  sent: "Message sent",
  replied: "Replied",
};

export function validDueDate(value: string | null) {
  if (value === null) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function dueFollowUp(person: Person, today: string) {
  const f = person.followUp;
  return Boolean(f?.dueDate && f.dueDate <= today && (f.status === "later" || f.status === "draft_ready"));
}

export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function localOffsetDate(days: number, from = new Date()) {
  const next = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return localToday(next);
}

export function personFollowUpSummary(person: Person, today = localToday()): string | null {
  const f = person.followUp;
  if (!f || f.status === "not_decided") return null;
  if (dueFollowUp(person, today)) return `Follow-up due · ${f.dueDate}`;
  if (f.status === "draft_ready") return f.dueDate ? `Draft ready · ${f.dueDate}` : "Follow-up · Draft ready";
  if (f.status === "later") return f.dueDate ? `Follow-up · ${f.dueDate}` : "Follow-up planned";
  if (f.status === "sent") return "Follow-up sent";
  if (f.status === "replied") return "Replied";
  if (f.status === "no_follow_up") return "No follow-up needed";
  return null;
}

export function linkedInSearchUrl(person: Person): string {
  const terms = [person.name, person.company, person.role].filter((v): v is string => Boolean(v && v.trim()));
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(terms.join(" "))}`;
}

export function latestConnectionStatus(state: NudgeState, personId: string): ConnectionStatus | null {
  const latest = relationshipCaptures(state)
    .filter((x) => x.capture.personId === personId)
    .sort((a, b) => b.capture.capturedAt - a.capture.capturedAt)[0];
  return latest?.capture.connectionStatus ?? null;
}

export function reconnectReasons(state: NudgeState, person: Person) {
  return currentMemory(state, person).filter((m) => m.category === "reason" || m.category === "commitment");
}

export function openCommitmentsForPerson(state: NudgeState, person: Person) {
  const commitments = currentMemory(state, person).filter((m) => m.category === "commitment");
  if (!commitments.length) return [];
  const outcomes = person.followUp?.outcomes ?? [];
  return commitments.filter((m) => !outcomes.some((o) => o.kind === "commitment_completed" && o.at >= m.createdAt));
}

export function personContextSummary(state: NudgeState, person: Person): string | null {
  const latest = relationshipCaptures(state)
    .filter((x) => x.capture.personId === person.id)
    .sort((a, b) => b.capture.capturedAt - a.capture.capturedAt)[0];
  const where = latest ? (latest.event?.name ?? "Outside an event") : null;
  const parts = [person.role?.trim(), person.company?.trim(), where].filter((v): v is string => Boolean(v));
  return parts.length > 0 ? parts.join(" · ") : null;
}

function naturalizeReasonLine(rawText: string, personName: string, category: "reason" | "commitment"): string {
  const trimmed = rawText.trim().replace(/\s+/g, " ");
  const escapedName = personName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Convert "Ask whether Lena would..." -> "I wanted to check whether you’d..."
  const askWhether = new RegExp(`^ask\\s+whether\\s+${escapedName}\\s+would\\s+(.+)$`, "i").exec(trimmed);
  if (askWhether?.[1]) {
    const rest = askWhether[1].replace(/[.!?]+$/, "");
    return `I wanted to check whether you’d ${rest}.`;
  }

  // Convert "Send/Share [Name] your/my/the X" -> "As promised, I wanted to follow up and share my/the X."
  const sendToName = new RegExp(`^(?:send|share)\\s+${escapedName}\\s+(.+)$`, "i").exec(trimmed);
  if (sendToName?.[1]) {
    const item = sendToName[1].replace(/\byour\b/gi, "my").replace(/[.!?]+$/, "");
    return category === "commitment"
      ? `As promised, I wanted to follow up and share ${item}.`
      : `I wanted to follow up and share ${item}.`;
  }

  // Convert local fallback prefixes cleanly into natural first-person prose
  const possibleCommitment = /^possible commitment you mentioned:\s*(.+)$/i.exec(trimmed);
  if (possibleCommitment?.[1]) {
    const inner = possibleCommitment[1].replace(/[.!?]+$/, "");
    return `Following up on what I mentioned (${inner.charAt(0).toLowerCase() + inner.slice(1)}).`;
  }
  const possibleReason = /^possible reason to follow up based on:\s*(.+)$/i.exec(trimmed);
  if (possibleReason?.[1]) {
    return `Thinking back to our conversation, I wanted to follow up on what we discussed.`;
  }

  const normalized = trimmed.replace(/\byour\b/gi, "my").replace(/[.!?]+$/, "");
  if (/^(?:i\b|as promised|following up|wanted to|here is)/i.test(normalized)) {
    return `${normalized}.`;
  }
  return category === "commitment"
    ? `Following up on my note to ${normalized.charAt(0).toLowerCase() + normalized.slice(1)}.`
    : `I wanted to follow up on ${normalized.charAt(0).toLowerCase() + normalized.slice(1)}.`;
}

export function relationshipDraft(
  state: NudgeState,
  person: Person,
  reasonId: string,
  options?: { shortInvite?: boolean },
) {
  const approved = currentMemory(state, person);
  const reason = approved.find((m) => (m.category === "reason" || m.category === "commitment") && m.id === reasonId);
  if (!reason) throw new Error("No clear reason to reconnect yet.");

  const firstName = person.name.trim().split(/\s+/)[0] || person.name.trim();
  const latestRow = relationshipCaptures(state)
    .filter((x) => x.capture.personId === person.id)
    .sort((a, b) => b.capture.capturedAt - a.capture.capturedAt)[0];
  const eventName = latestRow?.event?.name;
  const interest = approved.find((m) => m.category === "interest" && m.id !== reason.id);
  const bodyLine = naturalizeReasonLine(
    reason.text,
    person.name,
    reason.category === "commitment" ? "commitment" : "reason",
  );

  const isNotConnected = options?.shortInvite ?? latestConnectionStatus(state, person.id) === "Not yet";
  if (isNotConnected) {
    const opener = eventName ? `Hi ${firstName}, great meeting you at ${eventName}.` : `Hi ${firstName}, great meeting you recently.`;
    const invite = `${opener} ${bodyLine} Would be glad to connect here.`;
    return invite.length <= 280 ? invite : `${opener} Would be glad to stay in touch and connect here.`;
  }

  const greeting = eventName
    ? `Hi ${firstName},\n\nReally enjoyed our conversation at ${eventName}.`
    : `Hi ${firstName},\n\nReally enjoyed our recent conversation.`;

  const interestSentence = interest
    ? ` ${interest.text
        .replace(/^Topic or shared interest from your conversation:\s*/i, "It was great talking about ")
        .replace(/^You both discussed\s+/i, "It was great talking about ")
        .replace(/^Interested in\s+/i, "It was great talking about ")
        .replace(/\byour project\b/gi, "my project")
        .replace(/\.*$/, ".")}`
    : "";

  return `${greeting}${interestSentence}\n\n${bodyLine}\n\nHope your week is going well.`;
}

export function buildRelationshipFollowUpAiContext(
  state: NudgeState,
  person: Person,
  reasonId: string,
  options?: { shortInvite?: boolean },
): { context: string; hasExplicitCommitment: boolean; shortInvite: boolean } | null {
  const approved = currentMemory(state, person);
  const selectedReason = approved.find((m) => (m.category === "reason" || m.category === "commitment") && m.id === reasonId);
  if (!selectedReason) return null;

  const shortInvite = options?.shortInvite ?? latestConnectionStatus(state, person.id) === "Not yet";
  const hasExplicitCommitment = approved.some((m) => m.category === "commitment");
  const latestRow = relationshipCaptures(state)
    .filter((x) => x.capture.personId === person.id)
    .sort((a, b) => b.capture.capturedAt - a.capture.capturedAt)[0];

  const payload = {
    recipient: {
      name: person.name,
      ...(person.role ? { role: person.role } : {}),
      ...(person.company ? { company: person.company } : {}),
    },
    ...(latestRow?.event
      ? {
          event: {
            name: latestRow.event.name,
            ...(latestRow.event.topic ? { topic: latestRow.event.topic } : {}),
          },
        }
      : { metContext: "Outside an event" }),
    ...(state.profile
      ? {
          senderProfile: {
            ...(state.profile.industry ? { field: state.profile.industry } : {}),
            ...(state.profile.specialty ? { specialty: state.profile.specialty } : {}),
            ...(state.profile.location ? { city: state.profile.location } : {}),
          },
        }
      : {}),
    selectedReasonToReference: {
      category: selectedReason.category,
      text: selectedReason.text,
    },
    confirmedSharedInterests: approved.filter((m) => m.category === "interest").map((m) => m.text),
    hasExplicitCommitment,
    formatConstraint: shortInvite
      ? "Short LinkedIn connection invite note, strictly 260 characters or fewer, warm and specific, ending with a simple invitation to connect."
      : "Warm, natural follow-up message, 2 to 4 short sentences under 80 words. No corporate clichés, no em-dashes.",
  };

  return {
    context: JSON.stringify(payload),
    hasExplicitCommitment,
    shortInvite,
  };
}

export function validateRelationshipAiDraft(
  raw: unknown,
  opts: { hasExplicitCommitment: boolean; shortInvite: boolean },
): string | null {
  if (!raw || typeof raw !== "object") return null;
  const value = (raw as Record<string, unknown>)["draft"];
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s*—\s*/g, ", ").replace(/--+/g, ", ").trim();
  if (!cleaned || cleaned.length > 3000) return null;
  if (opts.shortInvite && cleaned.length > 280) return null;
  if (
    !opts.hasExplicitCommitment &&
    /\b(?:as promised|as agreed|i['’]ll send|i will send|i promised)\b/i.test(cleaned)
  ) {
    return null;
  }
  return cleaned;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

export function buildFollowUpCalendarIcs(
  state: NudgeState,
  person: Person,
  dueDate: string | null | undefined,
): string | null {
  if (!dueDate || !validDueDate(dueDate)) return null;
  const compactDay = dueDate.replace(/-/g, "");
  const context = personContextSummary(state, person);
  const reasons = reconnectReasons(state, person);
  const draft = person.followUp?.draft?.trim() ?? "";

  const descriptionLines: string[] = [];
  if (context) descriptionLines.push(`Context: ${context}`);
  if (reasons.length > 0) {
    descriptionLines.push(`Why reconnect: ${reasons.map((r) => r.text).join(" | ")}`);
  }
  if (draft) {
    descriptionLines.push("", `Draft message:`, draft);
  }
  if (descriptionLines.length === 0) {
    descriptionLines.push(`Open Nudge to review your notes with ${person.name}.`);
  }

  const safePersonUid = person.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "person";
  const uid = `nudge-followup-${safePersonUid}-${compactDay}@nudge.local`;
  const stamp = `${compactDay}T080000Z`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nudge//Relationship Companion//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(uid)}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${compactDay}T090000`,
    `DTEND:${compactDay}T091500`,
    `SUMMARY:${escapeIcsText(`Follow up with ${person.name.trim()}`)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join("\n"))}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Follow up with ${person.name.trim()}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadFollowUpCalendarIcs(
  state: NudgeState,
  person: Person,
  dueDate: string | null | undefined,
): boolean {
  const ics = buildFollowUpCalendarIcs(state, person, dueDate);
  if (!ics || typeof document === "undefined") return false;
  try {
    const slug = person.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "contact";
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `nudge-follow-up-${slug}-${dueDate}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
