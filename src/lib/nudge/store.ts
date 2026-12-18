import { useSyncExternalStore } from "react";
import type { ConnectionStatus, ConversationCapture, ConversationReview, NudgeEvent, NudgeState, Profile } from "./types";
import { canonicalDemoState, createDemoState, DEMO_EVENT_ID, DEMO_STORY } from "./demo";
import { validCapture, type CaptureInput } from "./conversation-capture";
import { cleanEventCopies, duplicateKey } from "./events-list";
import { migrateEventTiming, timingFromText } from "./event-timing";
import { beginTailoring, clearTailoring, mergeTailoredPrep, overridePrepFields, takeTailoringJob } from "./prep-tailoring";
import type { Prep, MemoryItem, RelationshipFollowUp } from "./types";
import { isDuplicateMemory, localMemoryProposals, migrateRelationships, relationshipCaptures, reviseCapture } from './relationship-memory';
import { EMPTY_FOLLOW_UP, localOffsetDate, reconnectReasons, validDueDate } from './relationship-follow-up';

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

function resolveCaptureEvent(current: NudgeState, eventId: string, newEventName = ""): { events: NudgeEvent[]; resolvedEventId: string } | null {
  const trimmedNew = newEventName.trim();
  if (trimmedNew) {
    if (trimmedNew.length > 200) return null;
    const candidate = { name: trimmedNew, type: "Meetup" as const, confirmed: true };
    const key = duplicateKey(candidate);
    const existing = key ? current.events.find((ev) => duplicateKey(ev) === key) : undefined;
    if (existing) return { events: current.events, resolvedEventId: existing.id };
    const createdId = Math.random().toString(36).slice(2, 10);
    const created: NudgeEvent = { ...candidate, timingVersion: 1, id: createdId, steps: 0, createdAt: Date.now() };
    return { events: [created, ...current.events], resolvedEventId: createdId };
  }
  if (eventId && !current.events.some((ev) => ev.id === eventId)) return null;
  return { events: current.events, resolvedEventId: eventId };
}

export const actions = {
  recordPersonConversation(
    input: CaptureInput,
    expectedDemo: boolean,
    eventId = "",
    extra?: {
      role?: string | null;
      company?: string | null;
      newEventName?: string;
      followUpIntent?: "yes" | "later" | "no" | null;
    },
  ) {
    load();
    if (demo !== expectedDemo || !validCapture(input)) return "";
    const nextRole = extra?.role?.trim() || null;
    const nextCompany = extra?.company?.trim() || null;
    if ((nextRole && nextRole.length > 120) || (nextCompany && nextCompany.length > 120)) return "";
    const eventResolution = resolveCaptureEvent(state, eventId, extra?.newEventName ?? "");
    if (!eventResolution) return "";
    const id = crypto.randomUUID();
    const personId = `person-${id}`;
    const trimmedName = input.name.trim();
    const now = Date.now();
    const capture: ConversationCapture = { ...input, name: trimmedName, id, eventId: eventResolution.resolvedEventId, personId, capturedAt: now };
    const initialFollowUp: RelationshipFollowUp | undefined =
      extra?.followUpIntent === "yes"
        ? { ...EMPTY_FOLLOW_UP, status: "later", dueDate: localOffsetDate(2) }
        : extra?.followUpIntent === "later"
          ? { ...EMPTY_FOLLOW_UP, status: "later", dueDate: null }
          : extra?.followUpIntent === "no"
            ? { ...EMPTY_FOLLOW_UP, status: "no_follow_up", dueDate: null }
            : undefined;
    const createdPerson = {
      id: personId,
      name: trimmedName,
      ...(nextRole ? { role: nextRole } : {}),
      ...(nextCompany ? { company: nextCompany } : {}),
      ...(initialFollowUp ? { followUp: initialFollowUp } : {}),
      createdAt: now,
      memory: [],
    };
    const nextPeople = [...(state.people ?? []), createdPerson];
    const next = eventResolution.resolvedEventId
      ? {
          ...state,
          people: nextPeople,
          events: eventResolution.events.map((e) =>
            e.id === eventResolution.resolvedEventId ? { ...e, conversations: [...(e.conversations ?? []), capture] } : e,
          ),
        }
      : {
          ...state,
          people: nextPeople,
          events: eventResolution.events,
          interactions: [...(state.interactions ?? []), capture],
        };
    return set(next, true) ? personId : "";
  },
  addInteraction(
    personId: string,
    note: string,
    expectedDemo: boolean,
    eventId = "",
    connectionStatus: ConnectionStatus | null = null,
    newEventName = "",
    followUpIntent: "yes" | "later" | "no" | null = null,
  ) {
    load();
    const person = state.people?.find((p) => p.id === personId);
    if (!person || demo !== expectedDemo || !note.trim() || note.length > 4000) return false;
    const eventResolution = resolveCaptureEvent(state, eventId, newEventName);
    if (!eventResolution) return false;
    const capture: ConversationCapture = {
      id: crypto.randomUUID(),
      eventId: eventResolution.resolvedEventId,
      personId,
      name: person.name,
      note,
      capturedAt: Date.now(),
      connectionStatus,
    };
    const nextPeople = followUpIntent
      ? (state.people ?? []).map((p) => {
          if (p.id !== personId) return p;
          const current = { ...EMPTY_FOLLOW_UP, ...p.followUp };
          const patched: RelationshipFollowUp =
            followUpIntent === "yes"
              ? { ...current, status: "later", dueDate: current.dueDate ?? localOffsetDate(2) }
              : followUpIntent === "later"
                ? { ...current, status: "later" }
                : { ...current, status: "no_follow_up", dueDate: null };
          return { ...p, followUp: patched };
        })
      : state.people;
    return set(
      eventResolution.resolvedEventId
        ? {
            ...state,
            ...(nextPeople ? { people: nextPeople } : {}),
            events: eventResolution.events.map((e) =>
              e.id === eventResolution.resolvedEventId ? { ...e, conversations: [...(e.conversations ?? []), capture] } : e,
            ),
          }
        : {
            ...state,
            ...(nextPeople ? { people: nextPeople } : {}),
            events: eventResolution.events,
            interactions: [...(state.interactions ?? []), capture],
          },
      true,
    );
  },
  linkPerson(captureId: string, personId: string, expectedDemo: boolean) {
    load();
    const current = relationshipCaptures(state).find(x => x.capture.id === captureId)?.capture;
    if (demo !== expectedDemo || !current || current.personId === personId || !state.people?.some(p => p.id === personId)) return false;
    const sourcePersonId = current.personId;
    const sourcePerson = state.people.find(p => p.id === sourcePersonId || p.memory.some(m => m.captureId === captureId));
    const move = (c: ConversationCapture) => c.id === captureId ? { ...c, personId } : c;
    const nextEvents = state.events.map(e => e.conversations ? { ...e, conversations: e.conversations.map(move) } : e);
    const nextInteractions = (state.interactions ?? []).map(move);
    const allAfter = [...nextEvents.flatMap(e => e.conversations ?? []), ...nextInteractions];
    const nextPeople = state.people
      .filter(p => p.id === personId || p.id !== sourcePerson?.id || allAfter.some(c => c.personId === p.id))
      .map(p => p.id === personId ? { ...p, memory: [...p.memory, ...(sourcePerson?.memory.filter(m => m.captureId === captureId) ?? [])].filter((m, i, all) => all.findIndex(x => x.id === m.id) === i) } : p);
    return set({ ...state, events: nextEvents, interactions: nextInteractions, people: nextPeople }, true);
  },
  mergePerson(fromPersonId: string, intoPersonId: string, expectedDemo: boolean) {
    load();
    const fromPerson = state.people?.find(p => p.id === fromPersonId);
    const intoPerson = state.people?.find(p => p.id === intoPersonId);
    if (demo !== expectedDemo || !fromPerson || !intoPerson || fromPersonId === intoPersonId) return false;
    const move = (c: ConversationCapture) => c.personId === fromPersonId ? { ...c, personId: intoPersonId } : c;
    const nextEvents = state.events.map(e => e.conversations ? { ...e, conversations: e.conversations.map(move) } : e);
    const nextInteractions = (state.interactions ?? []).map(move);
    const mergedMemory = [...intoPerson.memory, ...fromPerson.memory].filter((m, i, all) => all.findIndex(x => x.id === m.id) === i);
    const nextPeople = (state.people ?? []).filter(p => p.id !== fromPersonId).map(p => p.id === intoPersonId ? { ...p, memory: mergedMemory } : p);
    return set({ ...state, events: nextEvents, interactions: nextInteractions, people: nextPeople }, true);
  },
  updatePersonConnection(personId: string, connectionStatus: ConnectionStatus | null, expectedDemo: boolean) {
    load();
    if (demo !== expectedDemo) return false;
    const personCaptures = relationshipCaptures(state)
      .filter((x) => x.capture.personId === personId)
      .sort((a, b) => b.capture.capturedAt - a.capture.capturedAt);
    const latest = personCaptures[0]?.capture;
    if (!latest) return false;
    const patchCapture = (c: ConversationCapture) => (c.id === latest.id ? { ...c, connectionStatus } : c);
    return set(
      {
        ...state,
        events: state.events.map((e) => (e.conversations ? { ...e, conversations: e.conversations.map(patchCapture) } : e)),
        ...(state.interactions ? { interactions: state.interactions.map(patchCapture) } : {}),
      },
      true,
    );
  },
  updatePersonDetails(personId: string, patch: { name?: string; role?: string | null; company?: string | null }, expectedDemo: boolean) {
    load();
    const person = state.people?.find(p => p.id === personId);
    if (!person || demo !== expectedDemo) return false;
    const nextName = patch.name !== undefined ? patch.name.trim() : person.name;
    if (!nextName || nextName.length > 120) return false;
    const nextRole = patch.role !== undefined ? (patch.role?.trim() || null) : (person.role ?? null);
    const nextCompany = patch.company !== undefined ? (patch.company?.trim() || null) : (person.company ?? null);
    if ((nextRole && nextRole.length > 120) || (nextCompany && nextCompany.length > 120)) return false;
    const renameCapture = (c: ConversationCapture) => c.personId === personId ? { ...c, name: nextName } : c;
    return set({
      ...state,
      events: nextName !== person.name ? state.events.map(e => e.conversations ? { ...e, conversations: e.conversations.map(renameCapture) } : e) : state.events,
      ...(nextName !== person.name && state.interactions ? { interactions: state.interactions.map(renameCapture) } : {}),
      people: (state.people ?? []).map(p => p.id === personId ? { ...p, name: nextName, role: nextRole, company: nextCompany } : p),
    }, true);
  },
  addMemory(personId: string, captureId: string, sourceNote: string, text: string, category: MemoryItem['category'], origin: 'inference' | 'user', expectedDemo: boolean, quote = '', initialDecision?: 'pending' | 'approved') {
    load();
    const person = state.people?.find(p => p.id === personId);
    const capture = relationshipCaptures(state).find(x => x.capture.id === captureId && x.capture.personId === personId)?.capture;
    if (demo !== expectedDemo || !person || !capture || capture.note !== sourceNote || !text.trim() || text.length > 500 || (origin === 'inference' && (!quote || !sourceNote.includes(quote)))) return false;
    const rev = capture.revision ?? 0;
    if (isDuplicateMemory(person.memory, captureId, rev, text, category, origin, quote)) return false;
    const decision: MemoryItem['decision'] = origin === 'inference' ? 'pending' : (initialDecision ?? 'approved');
    const item: MemoryItem = { id: crypto.randomUUID(), captureId, revision: rev, text: text.trim(), quote, category, origin, decision, stale: false, createdAt: Date.now(), history: [] };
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
    if (demo !== expectedDemo || !note.trim() || note.length > 4000) return false;
    const inStandalone = state.interactions?.some(c => c.id === captureId) ?? false;
    const inEvent = state.events.some(e => e.conversations?.some(c => c.id === captureId));
    if (!inStandalone && !inEvent) return false;
    const now = Date.now();
    return set({
      ...state,
      ...(inStandalone && state.interactions ? { interactions: state.interactions.map(c => c.id === captureId ? reviseCapture(c, note, now) : c) } : {}),
      ...(inEvent ? { events: state.events.map(e => e.conversations ? { ...e, conversations: e.conversations.map(c => c.id === captureId ? reviseCapture(c, note, now) : c) } : e) } : {}),
    }, true);
  },
  deleteInteraction(captureId: string, expectedDemo: boolean) {
    load();
    if (demo !== expectedDemo) return false;
    const inStandalone = state.interactions?.some(c => c.id === captureId) ?? false;
    const inEvent = state.events.some(e => e.conversations?.some(c => c.id === captureId));
    if (!inStandalone && !inEvent) return false;
    return set({
      ...state,
      ...(inStandalone && state.interactions ? { interactions: state.interactions.filter(c => c.id !== captureId) } : {}),
      ...(inEvent ? { events: state.events.map(e => e.conversations ? { ...e, conversations: e.conversations.filter(c => c.id !== captureId) } : e) } : {}),
    }, true);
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
  captureConversation(
    eventId: string,
    input: CaptureInput,
    extra?: {
      role?: string | null;
      company?: string | null;
      followUpIntent?: "yes" | "later" | "no" | null;
    },
  ): boolean {
    load();
    const event = state.events.find((item) => item.id === eventId);
    if (!event || !validCapture(input)) return false;
    const nextRole = extra?.role?.trim() || null;
    const nextCompany = extra?.company?.trim() || null;
    if ((nextRole && nextRole.length > 120) || (nextCompany && nextCompany.length > 120)) return false;
    const id = crypto.randomUUID();
    const personId = `person-${id}`;
    const now = Date.now();
    const capture: ConversationCapture = { ...input, id, personId, eventId, capturedAt: now };
    const initialFollowUp: RelationshipFollowUp | undefined =
      extra?.followUpIntent === "yes"
        ? { ...EMPTY_FOLLOW_UP, status: "later", dueDate: localOffsetDate(2) }
        : extra?.followUpIntent === "later"
          ? { ...EMPTY_FOLLOW_UP, status: "later", dueDate: null }
          : extra?.followUpIntent === "no"
            ? { ...EMPTY_FOLLOW_UP, status: "no_follow_up", dueDate: null }
            : undefined;
    const hasPersonMeta = Boolean(nextRole || nextCompany || initialFollowUp);
    const nextPeople = hasPersonMeta
      ? [
          ...(state.people ?? []),
          {
            id: personId,
            name: input.name.trim(),
            ...(nextRole ? { role: nextRole } : {}),
            ...(nextCompany ? { company: nextCompany } : {}),
            ...(initialFollowUp ? { followUp: initialFollowUp } : {}),
            createdAt: now,
            memory: [],
          },
        ]
      : state.people;
    return set(
      {
        ...state,
        ...(nextPeople ? { people: nextPeople } : {}),
        events: state.events.map((item) =>
          item.id === eventId ? { ...item, conversations: [...(item.conversations ?? []), capture] } : item,
        ),
      },
      true,
    );
  },
  latestEventPersonId(eventId: string): string | null {
    load();
    const latest = state.events.find((item) => item.id === eventId)?.conversations?.at(-1);
    return latest?.personId ?? null;
  },
  seedDemoLenaPendingMemory(existingPersonId?: string): string {
    load();
    if (!demo) return "";
    let personId = existingPersonId && state.people?.some((p) => p.id === existingPersonId) ? existingPersonId : "";
    if (!personId) {
      const existingEventPerson = actions.latestEventPersonId(DEMO_EVENT_ID);
      if (existingEventPerson && state.people?.some((p) => p.id === existingEventPerson)) {
        personId = existingEventPerson;
      } else {
        const captured = actions.captureConversation(
          DEMO_EVENT_ID,
          { name: "Lena", note: DEMO_STORY.note, connectionStatus: "LinkedIn" },
          { role: "Fintech product", followUpIntent: "yes" },
        );
        if (!captured) return "";
        personId = actions.latestEventPersonId(DEMO_EVENT_ID) ?? "";
      }
    }
    if (!personId) return "";

    const person = state.people?.find((p) => p.id === personId);
    if (!person) return "";

    if (!person.role && !person.company && person.name.trim().toLowerCase() === "lena") {
      actions.updatePersonDetails(personId, { role: "Fintech product", company: null }, true);
    }
    if (!person.followUp || person.followUp.status === "not_decided") {
      actions.saveRelationshipFollowUp(personId, { status: "later", dueDate: localOffsetDate(2) }, true);
    }

    const updatedPerson = state.people?.find((p) => p.id === personId);
    const latestCapture = relationshipCaptures(state)
      .filter((x) => x.capture.personId === personId)
      .sort((a, b) => b.capture.capturedAt - a.capture.capturedAt)[0]?.capture;

    if (updatedPerson && latestCapture && !updatedPerson.memory.some((m) => m.origin !== "explicit")) {
      const canonicalReasonQuote = "She said she’d like to see it when it’s ready.";
      const canonicalInterestQuote = "We talked about AI reliability and my project.";
      const proposals = latestCapture.note.includes(canonicalReasonQuote)
        ? [
            {
              text: "Ask whether Lena would still like to see the project when it is ready.",
              quote: canonicalReasonQuote,
              category: "reason" as const,
            },
            ...(latestCapture.note.includes(canonicalInterestQuote)
              ? [
                  {
                    text: "You both discussed AI reliability and your project.",
                    quote: canonicalInterestQuote,
                    category: "interest" as const,
                  },
                ]
              : []),
          ]
        : localMemoryProposals(latestCapture).items;

      for (const p of proposals) {
        actions.addMemory(personId, latestCapture.id, latestCapture.note, p.text, p.category, "inference", true, p.quote);
      }
    }
    return personId;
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
  restoreBackup(rawJson: string): { ok: true; peopleCount: number; eventsCount: number } | { ok: false; error: string } {
    load();
    if (demo) return { ok: false, error: "Exit the demo before restoring a backup." };
    if (!rawJson.trim() || rawJson.length > 5_000_000) {
      return { ok: false, error: "This file doesn’t look like a valid Nudge backup." };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson, (key, value) => {
        if (key === "__proto__" || key === "constructor" || key === "prototype") return undefined;
        return value;
      });
    } catch {
      return { ok: false, error: "Couldn’t read this file. Choose a JSON backup exported from Nudge." };
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "This file doesn’t look like a valid Nudge backup." };
    }
    const rec = parsed as Record<string, unknown>;
    if (!Array.isArray(rec["events"])) {
      return { ok: false, error: "This backup is missing event data. Choose a backup exported from Nudge." };
    }
    const isValidCapture = (c: unknown) =>
      Boolean(
        c &&
          typeof c === "object" &&
          !Array.isArray(c) &&
          typeof (c as Record<string, unknown>)["id"] === "string" &&
          typeof (c as Record<string, unknown>)["name"] === "string" &&
          typeof (c as Record<string, unknown>)["note"] === "string",
      );
    const validEvents = rec["events"].every((ev) => {
      if (!ev || typeof ev !== "object" || Array.isArray(ev)) return false;
      const eRec = ev as Record<string, unknown>;
      if (typeof eRec["id"] !== "string" || typeof eRec["name"] !== "string") return false;
      if (eRec["conversations"] !== undefined && (!Array.isArray(eRec["conversations"]) || !eRec["conversations"].every(isValidCapture))) {
        return false;
      }
      return true;
    });
    if (!validEvents) {
      return { ok: false, error: "Some events in this backup couldn’t be read." };
    }
    if (rec["profile"] !== undefined && rec["profile"] !== null && (typeof rec["profile"] !== "object" || Array.isArray(rec["profile"]))) {
      return { ok: false, error: "The profile in this backup couldn’t be read." };
    }
    if (rec["people"] !== undefined) {
      if (
        !Array.isArray(rec["people"]) ||
        !rec["people"].every((p) => {
          if (!p || typeof p !== "object" || Array.isArray(p)) return false;
          const pRec = p as Record<string, unknown>;
          if (typeof pRec["id"] !== "string" || typeof pRec["name"] !== "string" || !Array.isArray(pRec["memory"])) return false;
          const validMemory = pRec["memory"].every(
            (m) =>
              m &&
              typeof m === "object" &&
              !Array.isArray(m) &&
              typeof (m as Record<string, unknown>)["id"] === "string" &&
              typeof (m as Record<string, unknown>)["text"] === "string" &&
              typeof (m as Record<string, unknown>)["category"] === "string" &&
              typeof (m as Record<string, unknown>)["decision"] === "string" &&
              (((m as Record<string, unknown>)["history"] === undefined) || Array.isArray((m as Record<string, unknown>)["history"])),
          );
          if (!validMemory) return false;
          if (pRec["followUp"] !== undefined && pRec["followUp"] !== null) {
            if (typeof pRec["followUp"] !== "object" || Array.isArray(pRec["followUp"])) return false;
            const fu = pRec["followUp"] as Record<string, unknown>;
            if (fu["outcomes"] !== undefined && !Array.isArray(fu["outcomes"])) return false;
            if (fu["draft"] !== undefined && typeof fu["draft"] !== "string") return false;
          }
          return true;
        })
      ) {
        return { ok: false, error: "Some saved people in this backup couldn’t be read." };
      }
    }
    if (rec["interactions"] !== undefined) {
      if (!Array.isArray(rec["interactions"]) || !rec["interactions"].every(isValidCapture)) {
        return { ok: false, error: "Some saved interactions in this backup couldn’t be read." };
      }
    }

    const sanitizedEvents = (rec["events"] as NudgeEvent[]).map((ev) => {
      const safeSourceUrl =
        typeof ev.sourceUrl === "string" && /^https?:\/\//i.test(ev.sourceUrl.trim()) ? ev.sourceUrl.trim() : undefined;
      const { sourceUrl: _removedUrl, ...rest } = ev;
      return migrateEventTiming({
        ...rest,
        ...(safeSourceUrl !== undefined ? { sourceUrl: safeSourceUrl } : {}),
      });
    });
    const cleaned = cleanEventCopies(sanitizedEvents);
    const rawActive = typeof rec["activeEventId"] === "string" ? rec["activeEventId"] : null;
    const resolvedActive = rawActive
      ? (cleaned.aliases.get(rawActive) ?? (cleaned.events.some((e) => e.id === rawActive) ? rawActive : null))
      : null;

    const candidate: NudgeState = {
      profile: (rec["profile"] as Profile | null | undefined) ?? null,
      events: cleaned.events,
      activeEventId: resolvedActive,
      ...(Array.isArray(rec["people"]) ? { people: rec["people"] as NonNullable<NudgeState["people"]> } : {}),
      ...(Array.isArray(rec["interactions"]) ? { interactions: rec["interactions"] as NonNullable<NudgeState["interactions"]> } : {}),
    };

    clearTailoring();
    if (!set(candidate, true)) {
      return { ok: false, error: "Couldn’t save the restored data on this device." };
    }
    return {
      ok: true,
      peopleCount: state.people?.length ?? 0,
      eventsCount: state.events.length,
    };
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
    try { localStorage.removeItem("nudge.backupNoticeDismissed"); } catch { /* ignore */ }
    clearTailoring();
    return true;
  },
};
