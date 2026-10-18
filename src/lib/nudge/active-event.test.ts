import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { actions } from "./store";
import { selectedEvent } from "./active-event";
import type { NudgeState } from "./types";

const read = (): NudgeState => JSON.parse(localStorage.getItem("nudge.v1") ?? "{}");
beforeEach(() => { actions.exitDemo(); actions.reset(); });
afterEach(() => { actions.exitDemo(); actions.reset(); });
describe("deliberate active event", () => {
  it("never falls back to the first of two events with null or stale selection", () => {
    actions.addEvent({ name: "Event A", type: "Other" }); actions.addEvent({ name: "Event B", type: "Other" });
    expect(read().events).toHaveLength(2);
    expect(selectedEvent(read().events, null)).toBeUndefined();
    expect(selectedEvent(read().events, "deleted")).toBeUndefined();
  });
  it("persists Event B through notes, event updates, and restoring real storage", () => {
    actions.addEvent({ name: "Event A", type: "Other" }); const b = actions.addEvent({ name: "Event B", type: "Other" });
    actions.setActive(b); actions.captureConversation(b, { name: "Marta", note: "AI", connectionStatus: null }); actions.updateEvent(b, { topic: "Product" });
    actions.exitDemo(); expect(read().activeEventId).toBe(b); expect(selectedEvent(read().events, read().activeEventId)?.name).toBe("Event B");
  });
  it("rejects nonexistent selections and clears the deleted active event", () => {
    const b = actions.addEvent({ name: "Event B", type: "Other" }); actions.setActive(b);
    expect(actions.setActive("wrong")).toBe(false); expect(read().activeEventId).toBe(b);
    actions.deleteEvent(b); expect(read().activeEventId).toBeNull();
  });
  it("clears stale timing when an existing date is edited ambiguously", () => {
    const b = actions.addEvent({ name: "Event B", type: "Other", dateText: "21 October 2026", startDateTime: "2026-10-21" });
    actions.updateEvent(b, { dateText: "21 October" });
    expect(read().events[0]?.startDateTime).toBeUndefined();
    actions.exitDemo(); expect(read().events[0]?.startDateTime).toBeUndefined();
  });
});