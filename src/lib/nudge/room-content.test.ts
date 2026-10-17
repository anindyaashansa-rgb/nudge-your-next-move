import { describe, expect, it } from "vitest";
import { createDemoState } from "./demo";
import { AWKWARD_NUDGE, UNRECEPTIVE_NUDGE, ROOM_SITUATIONS, feedbackDestination, roomContext, roomFallback, roomNudgeSchema, smallerLevel } from "./room-content";

describe("moment coaching rules", () => {
  it("provides all nine requested situations", () => {
    expect(ROOM_SITUATIONS.map((s) => s.id)).toEqual(["arrived", "groups", "alone", "approach", "join", "stalled", "leave", "language", "other"]);
  });
  it("enforces one example under twenty words and eighty words total", () => {
    const base = roomFallback("groups");
    expect(roomNudgeSchema.safeParse({ ...base, example: Array(20).fill("hello").join(" ") }).success).toBe(false);
    expect(roomNudgeSchema.safeParse({ ...base, nextMove: Array(39).fill("move").join(" ") }).success).toBe(false);
    expect(roomNudgeSchema.safeParse({ nextMove: Array(38).fill("move").join(" "), cue: Array(24).fill("notice").join(" "), example: "Hello", forNow: Array(24).fill("pause").join(" ") }).success).toBe(false);
  });
  it("keeps every fallback bounded including both smaller levels and alternative strategies", () => {
    for (const { id } of ROOM_SITUATIONS) for (const level of [0, 1, 2]) for (const strategy of [0, 1]) {
      expect(roomNudgeSchema.safeParse(roomFallback(id, level, strategy)).success, `${id}:${level}:${strategy}`).toBe(true);
    }
    expect(roomNudgeSchema.safeParse(AWKWARD_NUDGE).success).toBe(true);
    expect(roomNudgeSchema.safeParse(UNRECEPTIVE_NUDGE).success).toBe(true);
  });
  it("reduces groups from approach to observation to staying put with no required words", () => {
    const first = roomFallback("groups", 0);
    const small = roomFallback("groups", smallerLevel(0));
    const smallest = roomFallback("groups", smallerLevel(1));
    expect(first.nextMove).toContain("move close enough");
    expect(small.nextMove).toContain("don’t need to join");
    expect(smallest.nextMove).toContain("Stay where you are");
    expect(small.example).toBeNull(); expect(smallest.example).toBeNull();
    expect(smallerLevel(2)).toBe(2);
  });
  it("changes groups strategy from group entry to a conditional separate interaction", () => {
    expect(roomFallback("groups", 0, 1).nextMove).toContain("Instead of joining a group");
    expect(roomFallback("groups", 0, 1).nextMove).toContain("if you notice");
  });
  it("routes feedback to meaningful outcomes, not automatic congratulations or progress", () => {
    expect(feedbackDestination("worked")).toBe("worked");
    expect(feedbackDestination("awkward")).toBe("awkward");
    expect(feedbackDestination("unreceptive")).toBe("unreceptive");
    expect(feedbackDestination("changed")).toBe("situations");
    expect(feedbackDestination("again")).toBe("situations");
  });
  it("does not pass unconfirmed event facts or infer current struggles from challenges", () => {
    const state = createDemoState(); const event = state.events[0];
    if (!event) throw new Error("Missing fixture");
    const context = JSON.parse(roomContext({ ...event, confirmed: false, eventGoal: "Listen and learn" }, state.profile, "language", "", "initial", 0, 0, null, roomFallback("language")));
    expect(context.confirmedEvent).toBeNull();
    expect(context.eventGoal).toBe("Listen and learn");
    expect(context.approvedProfile.challenges).toEqual(state.profile?.challenges);
    expect(context.priority).toContain("not evidence of a current struggle");
  });
  it("limits custom context to the short self-reported situation", () => {
    const event = createDemoState().events[0]; if (!event) throw new Error("Missing fixture");
    const context = JSON.parse(roomContext(event, null, "other", "x".repeat(400), "initial", 0, 0, null, roomFallback("other")));
    expect(context.userDescription).toHaveLength(300);
    expect(context.approvedProfile).toBeNull();
  });
});