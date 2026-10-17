import { useSyncExternalStore } from "react";
import type { NudgeEvent, NudgeState, Profile } from "./types";

const KEY = "nudge.v1";
const EMPTY: NudgeState = { profile: null, events: [], activeEventId: null };

let state: NudgeState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
}

function set(next: NudgeState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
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
  return { ...s, hydrated };
}

export const actions = {
  setProfile(profile: Profile) {
    set({ ...state, profile });
  },
  addEvent(e: Omit<NudgeEvent, "id" | "steps" | "createdAt">): string {
    const id = Math.random().toString(36).slice(2, 10);
    set({ ...state, events: [{ ...e, id, steps: 0, createdAt: Date.now() }, ...state.events] });
    return id;
  },
  updateEvent(id: string, patch: Partial<NudgeEvent>) {
    set({ ...state, events: state.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  },
  deleteEvent(id: string) {
    set({ ...state, events: state.events.filter((e) => e.id !== id) });
  },
  setActive(id: string | null) {
    set({ ...state, activeEventId: id });
  },
  reset() {
    set(EMPTY);
  },
};
