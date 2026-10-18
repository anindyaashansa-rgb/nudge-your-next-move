import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { cleanEventCopies, eventAction, eventDate, eventGroups, eventSection, explicitGoal } from "./events-list";
import { actions } from "./store";
import { createDemoState } from "./demo";
import type { NudgeEvent, NudgeState } from "./types";

const now = new Date(2026, 9, 18, 12);
const event = (patch: Partial<NudgeEvent> = {}): NudgeEvent => ({ id: "event", name: "Product & AI Community Night", type: "Other", startDateTime: "2026-10-21T17:30", dateText: "21 Oct 2026 · 17:30", confirmed: true, steps: 0, createdAt: 1, ...patch });
const read = (): NudgeState => JSON.parse(localStorage.getItem("nudge.v1") ?? "{}");
beforeEach(() => { actions.exitDemo(); actions.reset(); });
afterEach(() => { vi.restoreAllMocks(); actions.exitDemo(); actions.reset(); });

describe("Events rules", () => {
  it("routes upcoming events without prep to preparation", () => { expect(eventAction(event(), now).destination).toBe("prep"); expect(eventSection(event(), now)).toBe("Upcoming"); });
  it("uses saved prep for prepared upcoming events", () => { const prep = createDemoState().events[0]?.prep; if (!prep) throw new Error("Missing sample prep"); expect(eventAction(event({ prep }), now).destination).toBe("prep"); });
  it("routes today's event to live Nudge", () => { expect(eventAction(event({ startDateTime: "2026-10-18" }), now).destination).toBe("room"); });
  it("routes past events with captures to their conversations", () => { const past = event({ startDateTime: "2026-10-17", conversations: [{ id: "note", eventId: "event", name: "Lena", note: "AI", capturedAt: 1, connectionStatus: null }] }); expect(eventAction(past, now).destination).toBe("conversations"); });
  it("routes past events without captures to details", () => { expect(eventAction(event({ startDateTime: "2026-10-17" }), now).destination).toBe("details"); });
  it("does not activate unknown or relative dates", () => { expect(eventDate(event({ startDateTime: undefined, dateText: "Next Thursday" }), now)).toBeUndefined(); expect(eventAction(event({ startDateTime: undefined, dateText: undefined }), now).destination).toBe("prep"); });
  it("uses date-only conservatively and respects a confirmed end time", () => { expect(eventSection(event({ startDateTime: "2026-10-18" }), now)).toBe("Today"); expect(eventSection(event({ startDateTime: "2026-10-18T09:00", endDateTime: "2026-10-18T11:30" }), now)).toBe("Past"); });
  it("sorts soonest upcoming and most recent past and omits empty sections", () => { const groups = eventGroups([event({ id: "later", startDateTime: "2026-10-23" }), event({ id: "older", startDateTime: "2026-10-15" }), event({ id: "soon" }), event({ id: "recent", startDateTime: "2026-10-17" })], now); expect(groups.map((group) => group.label)).toEqual(["Upcoming", "Past"]); expect(groups.map((group) => group.events.map((item) => item.id))).toEqual([["soon", "later"], ["recent", "older"]]); });
  it("never derives a goal from generic target wording", () => { expect(explicitGoal(event({ target: "Be curious" }))).toBeUndefined(); expect(explicitGoal(event({ eventGoal: "Explore career opportunities" }))).toBe("Explore career opportunities"); });
  it("updates the original event without duplicating or changing identity", () => { const id = actions.addEvent(event()); actions.captureConversation(id, { name: "Lena", note: "AI", connectionStatus: null }); const before = read().events[0]; expect(actions.updateEvent(id, { name: "Edited event", id: "wrong" })).toBe(true); expect(read().events).toHaveLength(1); expect(read().events[0]).toMatchObject({ id, name: "Edited event", conversations: before?.conversations, createdAt: before?.createdAt }); });
  it("repeated confirmed intake returns the same record but distinct dates remain distinct", () => { const id = actions.addEvent(event()); expect(actions.addEvent(event())).toBe(id); actions.addEvent(event({ dateText: "22 Oct 2026" })); expect(read().events).toHaveLength(2); });
  it("merges exact test copies preserving their captures and event reference", () => { const copies = cleanEventCopies([event(), event({ id: "copy", conversations: [{ id: "note", eventId: "copy", name: "Lena", note: "AI", capturedAt: 1, connectionStatus: null }] }), event({ id: "distinct", dateText: "22 Oct 2026" })]); expect(copies.events).toHaveLength(2); expect(copies.events[0]?.conversations?.[0]?.eventId).toBe("event"); expect(copies.aliases.get("copy")).toBe("event"); });
  it("demo starts and restarts with one canonical event", () => { actions.startDemo(); actions.startDemo(); expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events).toHaveLength(1); });
  it("keeps a failed edit or deletion intact", () => { const id = actions.addEvent(event()); vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Full"); }); expect(actions.updateEvent(id, { name: "Lost" })).toBe(false); expect(actions.deleteEvent(id)).toBe(false); expect(read().events[0]?.name).toBe("Product & AI Community Night"); });
});