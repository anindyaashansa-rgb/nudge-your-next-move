import type { ConnectionStatus, NudgeEvent } from "./types";

export const CONNECTION_STATUSES: ConnectionStatus[] = ["LinkedIn", "Other", "Not yet"];
export type CaptureInput = { name: string; note: string; connectionStatus: ConnectionStatus | null };

export function validCapture(input: CaptureInput): boolean {
  return Boolean(input.name.trim() && input.note.trim()) && input.name.length <= 120 && input.note.length <= 4000 &&
    (input.connectionStatus === null || CONNECTION_STATUSES.includes(input.connectionStatus));
}

export function conversationGroups(events: NudgeEvent[], eventId?: string) {
  return events.filter((event) => (!eventId || event.id === eventId) && event.conversations?.length).map((event) => ({
    event,
    conversations: [...(event.conversations ?? [])].sort((a, b) => b.capturedAt - a.capturedAt),
  }));
}

export function connectionLabel(status: ConnectionStatus | null): string | null {
  return status === "LinkedIn" ? "Connected on LinkedIn" : status === "Other" ? "Email / message exchanged" : status === "Not yet" ? "Not yet connected" : null;
}