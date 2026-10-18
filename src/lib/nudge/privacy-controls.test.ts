import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { actions, useNudge } from "./store";
import { DEMO_EVENT_ID, DEMO_PROFILE } from "./demo";
import { fallbackPrep } from "./content";
import { act, renderHook, cleanup } from "@testing-library/react";
import type { NudgeState } from "./types";

const empty = { profile: null, events: [], activeEventId: null };
const read = (): NudgeState => JSON.parse(localStorage.getItem("nudge.v1") ?? "{}");
function seed() {
  actions.setProfile(DEMO_PROFILE);
  const id = actions.addEvent({ name: "Privacy QA event", type: "Meetup", confirmed: true });
  actions.setActive(id);
  actions.updateEvent(id, { prep: fallbackPrep(DEMO_PROFILE, "Meetup") });
  actions.captureConversation(id, { name: "QA person", note: "Discussed testing. No promise made.", connectionStatus: null });
  const capture = read().events[0]?.conversations?.[0];
  if (!capture) throw new Error("Missing test capture");
  actions.saveConversationReview(id, capture.id, { discussed: "Testing", theyMentioned: "Testing", commitment: "No explicit commitment recorded.", possibleNextStep: "None", confirmedAt: 1 }, capture.note, false);
  actions.updateConversation(id, capture.id, { followUp: { status: "draft_ready", draft: "Hello, nice meeting you." } }, false);
  return id;
}
beforeEach(() => { actions.exitDemo(); actions.reset(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); actions.exitDemo(); actions.reset(); });

it("reset clears profile, events, prep, active event, notes, reviews, drafts/status and appearance", () => {
  seed();
  localStorage.setItem("nudge.theme", "dark");
  expect(read().events[0]?.conversations?.[0]?.followUp?.draft).toBe("Hello, nice meeting you.");
  expect(actions.reset()).toBe(true);
  expect(read()).toEqual(empty);
  expect(localStorage.getItem("nudge.theme")).toBeNull();
  actions.exitDemo();
  const { result } = renderHook(() => useNudge());
  expect(result.current).toMatchObject(empty);
});

it("refuses failed reset without clearing persisted or live data, and permits retry", () => {
  seed();
  const original = localStorage.getItem("nudge.v1");
  const { result } = renderHook(() => useNudge());
  const live = result.current;
  const failure = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
  expect(actions.reset()).toBe(false);
  expect(localStorage.getItem("nudge.v1")).toBe(original);
  expect(result.current).toEqual(live);
  failure.mockRestore();
  act(() => { expect(actions.reset()).toBe(true); });
  expect(read()).toEqual(empty);
});

it("demo edits and restart preserve all real records; reset later still permits a clean demo", () => {
  seed();
  const original = localStorage.getItem("nudge.v1");
  actions.startDemo();
  actions.setProfile({ ...DEMO_PROFILE, specialty: "Demo-only edit" });
  actions.captureConversation(DEMO_EVENT_ID, { name: "Sample", note: "Demo note", connectionStatus: null });
  expect(actions.reset()).toBe(false);
  actions.startDemo();
  const demoState: NudgeState = JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}");
  expect(demoState.profile?.specialty).toBe("Fintech");
  expect(demoState.events[0]?.conversations).toBeUndefined();
  actions.exitDemo();
  expect(localStorage.getItem("nudge.v1")).toBe(original);
  expect(actions.reset()).toBe(true);
  actions.startDemo();
  expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events[0].id).toBe(DEMO_EVENT_ID);
  actions.exitDemo();
  expect(read()).toEqual(empty);
});