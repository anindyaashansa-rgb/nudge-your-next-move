import { useSyncExternalStore } from "react";
import type { Prep } from "./types";

type Job = { token: symbol; baseline: Prep; overrides: Set<keyof Prep> };
const jobs = new Map<string, Job>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function beginTailoring(id: string, baseline: Prep) {
  const token = Symbol(id);
  jobs.set(id, { token, baseline, overrides: new Set() });
  notify();
  return token;
}

export function overridePrepFields(id: string, fields: (keyof Prep)[]) {
  fields.forEach((field) => jobs.get(id)?.overrides.add(field));
}

export function mergeTailoredPrep(current: Prep, baseline: Prep, generated: Partial<Prep>, overrides: ReadonlySet<keyof Prep>): Prep {
  const untouched = Object.fromEntries(Object.entries(generated).filter(([key]) => {
    const field = key as keyof Prep;
    return !overrides.has(field) && JSON.stringify(current[field]) === JSON.stringify(baseline[field]);
  }));
  return { ...current, ...untouched };
}

export function takeTailoringJob(id: string, token: symbol) {
  const job = jobs.get(id);
  if (!job || job.token !== token) return undefined;
  jobs.delete(id);
  notify();
  return job;
}

export function clearTailoring() {
  jobs.clear();
  notify();
}

export function usePrepTailoring(id: string) {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => jobs.has(id),
    () => false,
  );
}