import { describe, expect, it } from "vitest";
import { machineDate, migrateEventTiming, timingFromText } from "./event-timing";
import { eventSection } from "./events-list";
import { applyEventOverrides, confirmedEvent, EMPTY_EVENT, normalizeEventFacts } from "./event-input";
import type { NudgeEvent } from "./types";

const event = (patch: Partial<NudgeEvent>): NudgeEvent => ({ id: "A", name: "Event A", type: "Other", steps: 0, createdAt: 1, ...patch });
const now = new Date(2026, 9, 18, 12);
describe("confirmed timing", () => {
  it.each(["Next Thursday", "21 October", "10/11/2026", "31 February 2026"])("leaves ambiguous or invalid legacy wording unknown: %s", (dateText) => {
    const original = event({ dateText });
    expect(migrateEventTiming(original)).toEqual({ ...original, timingVersion: 1 });
    expect(migrateEventTiming(original).startDateTime).toBeUndefined();
    expect(eventSection(original, now)).toBe("Upcoming");
  });
  it("migrates a full date and explicit range without changing original text or inventing timezone", () => {
    const dateText = " 21 October 2026, 17:30–21:00 ";
    expect(migrateEventTiming(event({ dateText }))).toMatchObject({ dateText, startDateTime: "2026-10-21T17:30", endDateTime: "2026-10-21T21:00" });
  });
  it("stores timing at confirmation without inventing an end", () => {
    expect(confirmedEvent({ ...EMPTY_EVENT, name: "Event A", dateText: "21 October 2026, 17:30" }, {})).toMatchObject({ startDateTime: "2026-10-21T17:30" });
    expect(timingFromText("21 October 2026, 17:30").endDateTime).toBeUndefined();
  });
  it("uses machine timing rather than conflicting display wording", () => {
    expect(eventSection(event({ dateText: "18 October 2026, 09:00–10:00", startDateTime: "2026-10-21" }), now)).toBe("Upcoming");
    expect(eventSection(event({ dateText: "18 October 2026, 09:00–10:00", startDateTime: "2026-10-18" }), now)).toBe("Today");
  });
  it("respects the explicitly offset event calendar date rather than the viewer's day", () => {
    expect(eventSection(event({ startDateTime: "2026-10-19T00:30+02:00" }), new Date("2026-10-18T23:00:00Z"))).toBe("Today");
  });
  it("clears extraction timing on an ambiguous user date correction", () => {
    const facts = applyEventOverrides({ ...EMPTY_EVENT, name: "Event A", dateText: "21 October 2026", startDateTime: "2026-10-21", endDateTime: "2026-10-21T21:00" }, { dateText: "Next Thursday" });
    expect(confirmedEvent(facts, {})?.startDateTime).toBeUndefined();
    expect(confirmedEvent(facts, {})?.endDateTime).toBeUndefined();
  });
  it("rejects invented AI timing when the original source has no year", () => {
    const facts = normalizeEventFacts({ name: "Event A", dateText: "21 October", venue: null, topic: null, language: null, format: null, languageEvidence: null, formatEvidence: null, startDateTime: "2026-10-21", endDateTime: null, timingEvidence: "21 October 2026" }, "Event A, 21 October");
    expect(confirmedEvent(facts, {})?.startDateTime).toBeUndefined();
  });
  it("never remigrates a rejected AI-invented date after confirmation and reload", () => {
    const facts = normalizeEventFacts({ name: "Event A", dateText: "21 October 2026", venue: null, topic: null, language: null, format: null, languageEvidence: null, formatEvidence: null, startDateTime: "2026-10-21", endDateTime: null, timingEvidence: "21 October 2026" }, "Event A, 21 October");
    const confirmed = confirmedEvent(facts, {});
    expect(confirmed?.startDateTime).toBeUndefined();
    expect(migrateEventTiming(event(JSON.parse(JSON.stringify(confirmed))))).not.toHaveProperty("startDateTime");
  });
  it("rejects invalid machine dates and never infers an overnight end", () => {
    expect(machineDate("2026-02-31T18:00")).toBeUndefined();
    expect(timingFromText("21 October 2026, 22:00–01:00")).toEqual({ startDateTime: "2026-10-21T22:00" });
  });
});