import type { NudgeState, Person, RelationshipFollowUp } from './types';
import { currentMemory } from './relationship-memory';
export const EMPTY_FOLLOW_UP: RelationshipFollowUp = { dueDate: null, status: 'not_decided', draft: '', reasonId: null, outcomes: [] };
export function validDueDate(value: string | null) {
  if (value === null) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function dueFollowUp(person: Person, today: string) {
  const f = person.followUp;
  return Boolean(f?.dueDate && f.dueDate <= today && (f.status === 'later' || f.status === 'draft_ready'));
}
export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function reconnectReasons(state: NudgeState, person: Person) {
  return currentMemory(state, person).filter(m => m.category === 'reason' || m.category === 'commitment');
}
export function relationshipDraft(state: NudgeState, person: Person, reasonId: string) {
  const reason = reconnectReasons(state, person).find(m => m.id === reasonId);
  if (!reason) throw new Error('No clear reason to reconnect yet.');
  return `Hi ${person.name}, it was nice talking with you.\n\n${reason.text}\n\nWould you like to continue the conversation?`;
}
