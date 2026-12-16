import { useSyncExternalStore } from "react";
import type { ConversationCapture, ConversationReview, NudgeEvent, NudgeState, Profile } from "./types";
import { canonicalDemoState, createDemoState, DEMO_EVENT_ID } from "./demo";
import { validCapture, type CaptureInput } from "./conversation-capture";
import { cleanEventCopies, duplicateKey } from "./events-list";
import { migrateEventTiming, timingFromText } from "./event-timing";
import { beginTailoring, clearTailoring, mergeTailoredPrep, overridePrepFields, takeTailoringJob } from "./prep-tailoring";
import type { Prep, MemoryItem, RelationshipFollowUp } from "./types";
import { migrateRelationships, relationshipCaptures, reviseCapture } from './relationship-memory';
import { EMPTY_FOLLOW_UP, reconnectReasons, validDueDate } from './relationship-follow-up';

const KEY = "nudge.v1";
const DEMO_KEY = "nudge.demo.v1";
const EMPTY: NudgeState = { profile: null, events: [], activeEventId: null };

let state: NudgeState = EMPTY;
let loaded = false;
let demo = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const sample = sessionStorage.getItem(DEMO_KEY);
    if (sample) {
      state = canonicalDemoState(JSON.parse(sample));
      demo = true;
      cleanLoadedCopies();
      const related = migrateRelationships(state);
      if (related !== state) set(related, true);
      return;
    }
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...JSON.parse(raw) };
    cleanLoadedCopies();
    const related = migrateRelationships(state);
    if (related !== state) set(related, true);
  } catch {
    /* ignore */
  }
}

function cleanLoadedCopies() {
  const migrated = state.events.map(migrateEventTiming);
  const cleaned = cleanEventCopies(migrated);
  if (cleaned.events.length === state.events.length && migrated.every((event, index) => event === state.events[index])) return;
  const next = { ...state, events: cleaned.events, activeEventId: state.activeEventId ? cleaned.aliases.get(state.activeEventId) ?? state.activeEventId : null };
  set(next, true);
}

function set(next: NudgeState, requirePersistence = false) {
  next = migrateRelationships(next);
  try {
    if (demo) sessionStorage.setItem(DEMO_KEY, JSON.stringify(next));
    else localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    if (requirePersistence) return false;
  }
  state = next;
  listeners.forEach((l) => l());
  return true;
}

export function useNudge() {
  const s = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      load();
      return state;
    },
    () => EMPTY,
  );
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return { ...s, hydrated, isDemo: hydrated && demo };
}

export const actions = {
  addInteraction(personId: string, note: string, expectedDemo: boolean, eventId = '') {
    load();
    const person = state.people?.find(p => p.id === personId);
    if (!person || demo !== expectedDemo || !note.trim() || note.length > 4000) return false;
    if (eventId && !state.events.some(e => e.id === eventId)) return false;
    const capture: ConversationCapture = { id: crypto.randomUUID(), eventId, personId, name: person.name, note, capturedAt: Date.now(), connectionStatus: null };
    return set(eventId ? { ...state, events: state.events.map(e => e.id === eventId ? { ...e, conversations: [...(e.conversations ?? []), capture] } : e) } : { ...state, interactions: [...(state.interactions ?? []), capture] }, true);
  },
  linkPerson(captureId: string, personId: string, expectedDemo: boolean) {
    load();
    if (demo !== expectedDemo || !state.people?.some(p => p.id === personId) || !relationshipCaptures(state).some(x => x.capture.id === captureId)) return false;
    const sourcePerson = state.people.find(p => p.memory.some(m => m.captureId === captureId));
    const move = (c: ConversationCapture) => c.id === captureId ? { ...c, personId } : c;
    return set({ ...state, events: state.events.map(e => e.conversations ? { ...e, conversations: e.conversations.map(move) } : e), interactions: (state.interactions ?? []).map(move), people: state.people.map(p => p.id === personId ? { ...p, memory: [...p.memory, ...(sourcePerson?.memory.filter(m => m.captureId === captureId) ?? [])].filter((m, i, all) => all.findIndex(x => x.id === m.id) === i) } : p) }, true);
  },
  addMemory(personId: string, captureId: string, sourceNote: string, text: string, category: MemoryItem['category'], origin: 'inference' | 'user', expectedDemo: boolean, quote = '') {
    load();
    const capture = relationshipCaptures(state).find(x => x.capture.id === captureId && x.capture.personId === personId)?.capture;
    if (demo !== expectedDemo || !capture || capture.note !== sourceNote || !text.trim() || text.length > 500 || (origin === 'inference' && (!quote || !sourceNote.includes(quote)))) return false;
    const item: MemoryItem = { id: crypto.randomUUID(), captureId, revision: capture.revision ?? 0, text: text.trim(), quote, category, origin, decision: 'pending', stale: false, createdAt: Date.now(), history: [] };
    return set({ ...state, people: (state.people ?? []).map(p => p.id === personId ? { ...p, memory: [...p.memory, item] } : p) }, true);
  },
  decideMemory(personId: string, itemId: string, decision: MemoryItem['decision'], text: string, expectedDemo: boolean) {
    load();
    const item = state.people?.find(p => p.id === personId)?.memory.find(m => m.id === itemId);
    if (demo !== expectedDemo || !item || item.stale || !text.trim() || text.length > 4000) return false;
    return set({ ...state, people: (state.people ?? []).map(p => p.id === personId ? { ...p, memory: p.memory.map(m => m.id === itemId ? { ...m, text: text.trim(), ...(text.trim() !== m.text ? { origin: 'user' as const } : {}), decision, history: [...m.history, { text: m.text, decision: m.decision, at: Date.now() }] } : m) } : p) }, true);
  },
  saveRelationshipFollowUp(personId: string, patch: Partial<Omit<RelationshipFollowUp, 'outcomes'>>, expectedDemo: boolean) {
    load();
    const person = state.people?.find(p => p.id === personId);
    if (!person || demo !== expectedDemo || patch.status === 'sent' || patch.status === 'replied') return false;
    const next = { ...EMPTY_FOLLOW_UP, ...person.followUp, ...patch };
    if (!validDueDate(next.dueDate) || next.draft.length > 3000 || (next.reasonId && !reconnectReasons(state, person).some(m => m.id === next.reasonId))) return false;
    return set({ ...state, people: (state.people ?? []).map(p => p.id === personId ? { ...p, followUp: next } : p) }, true);
  },
  recordRelationshipOutcome(personId: string, kind: 'sent' | 'replied' | 'commitment_completed', detail: string, expectedDemo: boolean) {
    load();
    const person = state.people?.find(p => p.id === personId);
    if (!person || demo !== expectedDemo || !detail.trim() || detail.length > 500) return false;
    if (kind === 'commitment_completed' && !reconnectReasons(state, person).some(m => m.category === 'commitment')) return false;
    const current = { ...EMPTY_FOLLOW_UP, ...person.followUp };
    return set({ ...state, people: (state.people ?? []).map(p => p.id === personId ? { ...p, followUp: { ...current, ...(kind !== 'commitment_completed' ? { status: kind, dueDate: null } : {}), outcomes: [...current.outcomes, { kind, detail: detail.trim(), at: Date.now() }] } } : p) }, true);
  },
  deletePerson(personId: string, expectedDemo: boolean) {
    load();
    if (demo !== expectedDemo || !state.people?.some(p => p.id === personId)) return false;
    return set({ ...state, people: state.people.filter(p => p.id !== personId), interactions: (state.interactions ?? []).filter(c => c.personId !== personId), events: state.events.map(e => e.conversations ? { ...e, conversations: e.conversations.filter(c => c.personId !== personId) } : e) }, true);
  },
  editInteraction(captureId: string, note: string, expectedDemo: boolean) {
    load();
    if (demo !== expectedDemo || !note.trim() || note.length > 4000 || !state.interactions?.some(c => c.id === captureId)) return false;
    return set({ ...state, interactions: state.interactions.map(c => c.id === captureId ? reviseCapture(c, note, Date.now()) : c) }, true);
  },
  deleteInteraction(captureId: string, expectedDemo: boolean) {
    load();
    if (demo !== expectedDemo || !state.interactions?.some(c => c.id === captureId)) return false;
    return set({ ...state, interactions: state.interactions.filter(c => c.id !== captureId) }, true);
  },
  saveConversationReview(eventId: string, captureId: string, review: ConversationReview, sourceNote: string, expectedDemo: boolean) {
    return actions.updateConversation(eventId, captureId, { review }, expectedDemo, sourceNote);
  },
  updateConversation(eventId: string, captureId: string, patch: Pick<Partial<ConversationCapture>, "review" | "followUp">, expectedDemo: boolean, sourceNote?: string): boolean {
    load();
    const capture = state.events.find((event) => event.id === eventId)?.conversations?.find((item) => item.id === captureId);
    if (demo !== expectedDemo || !capture || (sourceNote !== undefined && capture.note !== sourceNote)) return false;
    return set({ ...state, events: state.events.map((event) => event.id === eventId ? { ...event, conversations: (event.conversations ?? []).map((item) => item.id === captureId ? { ...item, ...patch, ...(patch.review ? { stale: false, reviewHistory: [...(item.reviewHistory ?? []), ...(item.review ? [item.review] : [])] } : {}) } : item) } : event) }, true);
  },
  updateDemoJourney(patch: Partial<NonNullable<NudgeState["demoJourney"]>>) {
    load();
    if (!demo) return false;
    return set({ ...state, demoJourney: { mode: "guided", ...state.demoJourney, ...patch } }, true);
  },
  beginPrepTailoring(id: string, baseline: Prep) {
    return beginTailoring(id, baseline);
  },
  completePrepTailoring(id: string, token: symbol, generated: Partial<Prep> | null) {
    const job = takeTailoringJob(id, token);
    const event = state.events.find((item) => item.id === id);
    if (!job || !event?.prep || !generated?.anchors?.length) return false;
    return actions.updateEvent(id, { prep: mergeTailoredPrep(event.prep, job.baseline, generated, job.overrides) });
  },
  editPrep(id: string, patch: Partial<Prep>, eventPatch: Partial<NudgeEvent> = {}) {
    const event = state.events.find((item) => item.id === id);
    if (!event?.prep) return false;
    const saved = actions.updateEvent(id, { ...eventPatch, prep: { ...event.prep, ...patch } });
    if (saved) overridePrepFields(id, Object.keys(patch) as (keyof Prep)[]);
    return saved;
  },
  editConversation(eventId: string, captureId: string, note: string): boolean {
    load();
    const event = state.events.find((item) => item.id === eventId);
    if (!note.trim() || note.length > 4000 || !event?.conversations?.some((item) => item.id === captureId)) return false;
    return set({ ...state, events: state.events.map((item) => item.id === eventId
      ? { ...item, conversations: (item.conversations ?? []).map((capture) => capture.id === captureId ? reviseCapture(capture, note, Date.now()) : capture) } : item) }, true);
  },
  deleteConversation(eventId: string, captureId: string): boolean {
    load();
    if (!state.events.find((item) => item.id === eventId)?.conversations?.some((item) => item.id === captureId)) return false;
    return set({ ...state, events: state.events.map((item) => item.id === eventId
      ? { ...item, conversations: (item.conversations ?? []).filter((capture) => capture.id !== captureId) } : item) }, true);
  },
  captureConversation(eventId: string, input: CaptureInput): boolean {
    load();
    const event = state.events.find((item) => item.id === eventId);
    if (!event || !validCapture(input)) return false;
    const capture = { ...input, id: crypto.randomUUID(), eventId, capturedAt: Date.now() };
    return set({ ...state, events: state.events.map((item) => item.id === eventId
      ? { ...item, conversations: [...(item.conversations ?? []), capture] } : item) }, true);
  },
  startDemo() {
    load();
    clearTailoring();
    const previousDemo = demo;
    demo = true;
    if (!set(createDemoState(), true)) { demo = previousDemo; return ''; }
    return DEMO_EVENT_ID;
  },
  exitDemo() {
    clearTailoring();
    demo = false;
    state = EMPTY;
    try {
      sessionStorage.removeItem(DEMO_KEY);
      const raw = localStorage.getItem(KEY);
      if (raw) state = migrateRelationships({ ...EMPTY, ...JSON.parse(raw) });
    } catch { /* ignore */ }
    loaded = true;
    listeners.forEach((l) => l());
  },
  setProfile(profile: Profile) {
    load();
    return set({ ...state, profile }, true);
  },
  addEvent(e: Omit<NudgeEvent, "id" | "steps" | "createdAt">): string {
    load();
    const key = duplicateKey(e);
    const existing = key ? state.events.find((event) => duplicateKey(event) === key) : undefined;
    if (existing) return existing.id;
    const id = Math.random().toString(36).slice(2, 10);
    return set({ ...state, events: [{ ...e, timingVersion: 1, id, steps: 0, createdAt: Date.now() }, ...state.events] }, true) ? id : "";
  },
  updateEvent(id: string, patch: Partial<NudgeEvent>) {
    load();
    const existing = state.events.find((event) => event.id === id);
    if (!existing) return false;
    if (Object.prototype.hasOwnProperty.call(patch, "dateText") && patch.dateText !== existing.dateText) {
      patch = { ...patch, startDateTime: undefined, endDateTime: undefined, ...timingFromText(patch.dateText), timingVersion: 1 };
    }
    return set({ ...state, events: state.events.map((e) => (e.id === id ? { ...e, ...patch, id: e.id, createdAt: e.createdAt } : e)) }, true);
  },
  deleteEvent(id: string) {
    load();
    if (!state.events.some((event) => event.id === id)) return false;
    return set({ ...state, events: state.events.filter((e) => e.id !== id), activeEventId: state.activeEventId === id ? null : state.activeEventId }, true);
  },
  setActive(id: string | null) {
    load();
    if (id !== null && !state.events.some((event) => event.id === id)) return false;
    if (state.activeEventId === id) return true;
    return set({ ...state, activeEventId: id }, true);
  },
  reset() {
    load();
    if (demo) return false;
    let previousTheme: string | null;
    try {
      previousTheme = localStorage.getItem("nudge.theme");
      localStorage.removeItem("nudge.theme");
    } catch { return false; }
    if (!set(EMPTY, true)) {
      try { if (previousTheme !== null) localStorage.setItem("nudge.theme", previousTheme); } catch { /* storage remains unavailable */ }
      return false;
    }
    clearTailoring();
    return true;
  },
};
