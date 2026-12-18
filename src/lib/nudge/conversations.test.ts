import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { actions } from "./store";
import { conversationGroups } from "./conversation-capture";
import { DEMO_EVENT_ID } from "./demo";
import type { NudgeState } from "./types";

const read = (key = "nudge.v1"): NudgeState => JSON.parse((key === "nudge.v1" ? localStorage : sessionStorage).getItem(key) ?? "{}");
let eventId: string;
const input = { name: "Lena", note: "She’s interested in my project. No promise made.", connectionStatus: "LinkedIn" as const };
beforeEach(() => { actions.exitDemo(); actions.reset(); eventId = actions.addEvent({ name: "Product & AI Community Night", type: "Meetup", confirmed: true }); });
afterEach(() => { actions.exitDemo(); actions.reset(); });

describe("saved conversations", () => {
  it("filters Event A to Lena and Adam, and removing the explicit filter restores Marta from Event B", () => {
    actions.captureConversation(eventId, input); actions.captureConversation(eventId, { ...input, name: "Adam" });
    const b = actions.addEvent({ name: "Event B", type: "Other" }); actions.captureConversation(b, { ...input, name: "Marta" }); actions.setActive(b);
    expect(conversationGroups(read().events, eventId).flatMap((g) => g.conversations.map((c) => c.name)).sort()).toEqual(["Adam", "Lena"]);
    expect(conversationGroups(read().events).flatMap((g) => g.conversations.map((c) => c.name)).sort()).toEqual(["Adam", "Lena", "Marta"]);
    expect(conversationGroups(read().events, "missing")).toEqual([]);
  });
  it("lists each capture automatically, grouped by its own event, without a second save", () => {
    actions.captureConversation(eventId, input);
    const second = actions.addEvent({ name: "Another night", type: "Meetup" });
    actions.captureConversation(second, { ...input, name: "Adam", connectionStatus: null });
    const groups = conversationGroups(read().events);
    expect(groups).toHaveLength(2);
    expect(groups.find((group) => group.event.id === eventId)?.conversations[0]).toMatchObject({ name: "Lena", eventId });
    expect(groups.find((group) => group.event.id === second)?.conversations[0]).toMatchObject({ name: "Adam", eventId: second });
  });
  it("updates the same record without duplicating or changing its capture time or other fields", () => {
    actions.captureConversation(eventId, input);
    const before = read().events[0]?.conversations?.[0];
    if (!before) throw new Error("Missing capture");
    expect(actions.editConversation(eventId, before.id, "  My edited rough note\nStill informal.  ")).toBe(true);
    expect(read().events[0]?.conversations).toEqual([{
      ...before,
      note: "  My edited rough note\nStill informal.  ",
      originalNote: before.note,
      revision: 1,
      revisions: [{ note: before.note, revision: 0, changedAt: expect.any(Number) }],
      stale: true,
    }]);
    expect(actions.editConversation(eventId, before.id, " ")).toBe(false);
  });
  it("deletes only the targeted conversation and preserves the event", () => {
    actions.captureConversation(eventId, input);
    actions.captureConversation(eventId, { ...input, name: "Adam" });
    const first = read().events[0]?.conversations?.[0];
    if (!first) throw new Error("Missing capture");
    expect(actions.deleteConversation(eventId, first.id)).toBe(true);
    expect(read().events[0]?.id).toBe(eventId);
    expect(read().events[0]?.conversations?.map((capture) => capture.name)).toEqual(["Adam"]);
    expect(actions.deleteConversation(eventId, first.id)).toBe(false);
  });
  it("keeps demo edits and deletion separate from real saved conversations", () => {
    actions.captureConversation(eventId, input);
    const original = localStorage.getItem("nudge.v1");
    actions.startDemo(); actions.captureConversation(DEMO_EVENT_ID, input);
    const capture = read("nudge.demo.v1").events[0]?.conversations?.[0];
    if (!capture) throw new Error("Missing demo capture");
    expect(actions.editConversation(DEMO_EVENT_ID, capture.id, "Sample edit")).toBe(true);
    expect(actions.deleteConversation(DEMO_EVENT_ID, capture.id)).toBe(true);
    expect(read("nudge.demo.v1").events[0]?.conversations).toEqual([]);
    expect(localStorage.getItem("nudge.v1")).toBe(original);
  });
  it("shows no fabricated rows when there are no captures", () => {
    expect(conversationGroups(read().events)).toEqual([]);
  });
});