import type { ConnectionStatus } from "./types";

export const CONNECTION_STATUSES: ConnectionStatus[] = ["LinkedIn", "Other", "Not yet"];
export type CaptureInput = { name: string; note: string; connectionStatus: ConnectionStatus | null };

export function validCapture(input: CaptureInput): boolean {
  return Boolean(input.name.trim() && input.note.trim()) &&
    (input.connectionStatus === null || CONNECTION_STATUSES.includes(input.connectionStatus));
}