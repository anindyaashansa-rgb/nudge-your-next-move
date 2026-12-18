import { describe, expect, it } from "vitest";
import { createDemoState } from "./demo";
import { AWKWARD_NUDGE, UNRECEPTIVE_NUDGE, ROOM_SITUATIONS, INTERNAL_SITUATIONS, CONTEXTUAL_SITUATIONS, customRoomFallback, isConcreteCustomNudge, needsSafetyFallback, roomSituations, feedbackDestination, roomContext, roomFallback, roomNudgeSchema, smallerLevel, personalizeRoomNudge, roomSafetyContext } from "./room-content";

describe("moment coaching rules", () => {
  it("gives the occupied-after-talk scenario one concrete waiting action", () => {
    const result = customRoomFallback("I wanted to speak to someone after the talk but now they’re already talking to three other people.");
    expect(result?.nextMove).toBe("Don’t interrupt the conversation yet. Stay nearby if it feels natural and wait for the group to break or someone to step away.");
    expect(result?.example).toBeNull();
    expect(roomNudgeSchema.safeParse(result).success).toBe(true);
  });
  it("requires clarification rather than guessing an action for ambiguous custom input", () => {
    expect(customRoomFallback("I’m not sure about this")).toBeNull();
  });
  it("rejects abstract self-help even when it includes a physical pause", () => {
    expect(isConcreteCustomNudge({ ...roomFallback("other"), nextMove: "Pause and identify the part of this moment you can act on." })).toBe(false);
    expect(isConcreteCustomNudge(roomFallback("groups"))).toBe(true);
  });
  it("provides the six non-overlapping core situations", () => {
    expect(ROOM_SITUATIONS.map((s) => s.id)).toEqual(["arrived", "groups", "start", "stalled", "touch", "other"]);
  });
  it("enforces one example under twenty words and eighty words total", () => {
    const base = roomFallback("groups");
    expect(roomNudgeSchema.safeParse({ ...base, example: Array(20).fill("hello").join(" ") }).success).toBe(false);
    expect(roomNudgeSchema.safeParse({ ...base, nextMove: Array(39).fill("move").join(" ") }).success).toBe(false);
    expect(roomNudgeSchema.safeParse({ nextMove: Array(38).fill("move").join(" "), cue: Array(24).fill("notice").join(" "), example: "Hello", forNow: Array(24).fill("pause").join(" ") }).success).toBe(false);
  });
  it("keeps every fallback bounded including both smaller levels and alternative strategies", () => {
    for (const { id } of [...ROOM_SITUATIONS, ...INTERNAL_SITUATIONS, ...CONTEXTUAL_SITUATIONS]) for (const level of [0, 1, 2]) for (const strategy of [0, 1]) {
      expect(roomNudgeSchema.safeParse(roomFallback(id, level, strategy)).success, `${id}:${level}:${strategy}`).toBe(true);
    }
    expect(roomNudgeSchema.safeParse(AWKWARD_NUDGE).success).toBe(true);
    expect(roomNudgeSchema.safeParse(UNRECEPTIVE_NUDGE).success).toBe(true);
  });
  it("reduces groups from approach to observation to staying put with no required words", () => {
    const first = roomFallback("groups", 0);
    const small = roomFallback("groups", smallerLevel(0));
    const smallest = roomFallback("groups", smallerLevel(1));
    expect(first.nextMove).toContain("move closer when there’s a natural pause");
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
  it("shows exactly nine defaults for a confirmed English event without speakers", () => {
    const event = createDemoState().events[0]; if (!event) throw new Error("Missing fixture");
    const { prep: _prep, ...withoutPrep } = event;
    expect(roomSituations(withoutPrep).map((s) => s.id)).toEqual(ROOM_SITUATIONS.map((s) => s.id));
  });
  it("shows language only for confirmed unknown, mixed, or reported language context", () => {
    const event = createDemoState().events[0]; if (!event) throw new Error("Missing fixture");
    const visible = (language: string | undefined, confirmed = true, description = "") => roomSituations({ ...event, language, confirmed }, description).some((s) => s.id === "language");
    expect(visible("English")).toBe(false);
    expect(visible("Polish")).toBe(false);
    expect(visible("Not specified")).toBe(true);
    expect(visible(undefined)).toBe(true);
    expect(visible("Multilingual")).toBe(true);
    expect(visible("English / Polish")).toBe(true);
    expect(visible(undefined, false)).toBe(false);
    expect(visible("English", true, "People are speaking another language")).toBe(true);
  });
  it("requires confirmed speaker evidence or the speaker intention", () => {
    const event = createDemoState().events[0]; if (!event) throw new Error("Missing fixture");
    const { prep: _prep, ...withoutPrep } = event;
    const visible = (e: typeof event) => roomSituations(e).some((s) => s.id === "speaker");
    expect(visible(withoutPrep)).toBe(false);
    expect(visible(event)).toBe(true);
    expect(visible({ ...event, confirmed: false })).toBe(false);
    expect(visible({ ...withoutPrep, eventGoal: "Talk to a speaker" })).toBe(true);
  });
  it.each(["I feel unsafe", "Someone threatened me", "I am being followed", "Someone followed me", "Someone is following me", "I was harassed", "Someone touched me without consent", "Someone touched me without my permission", "I cannot leave", "They won't let me leave", "I'm in danger"])("stops networking for explicit safety context: %s", (text) => {
    expect(needsSafetyFallback(text)).toBe(true);
  });
  it.each(["I feel awkward", "I feel uncomfortable starting a conversation", "I'm nervous", "I'm not unsafe, just unsure how to start", "I don't feel threatened", "I followed the agenda"])("keeps ordinary social context in normal coaching: %s", (text) => {
    expect(needsSafetyFallback(text)).toBe(false);
  });
  it("preserves the original custom description and prioritizes confirmed facts before intention", () => {
    const event = createDemoState().events[0]; if (!event) throw new Error("Missing fixture");
    const context = JSON.parse(roomContext(event, null, "other", "  I feel awkward  ", "initial", 0, 0, null, roomFallback("other")));
    expect(context.userDescription).toBe("  I feel awkward  ");
    expect(context.priority.indexOf("confirmed event information")).toBeLessThan(context.priority.indexOf("event goal"));
  });
  it.each([...ROOM_SITUATIONS, ...INTERNAL_SITUATIONS, ...CONTEXTUAL_SITUATIONS])("keeps all three difficulty levels distinct for $id", ({ id }) => {
    const levels = [0, 1, 2].map((level) => roomFallback(id, level));
    expect(new Set(levels.map((n) => n.nextMove)).size).toBe(3);
    expect(levels[1]?.example).toBeNull();
    expect(levels[2]?.example).toBeNull();
    expect(roomFallback(id, 0, 1).nextMove).not.toBe(levels[0]?.nextMove);
  });
  it("never allows AI personalization to increase a smaller step", () => {
    const baseline = roomFallback("groups", 2);
    const generated = roomFallback("groups", 0);
    expect(personalizeRoomNudge("groups", "smaller", baseline, generated)).toEqual(baseline);
  });
  it("keeps the designed initial action while tailoring only the cue and optional words", () => {
    const baseline = roomFallback("groups");
    const generated = roomFallback("touch");
    const result = personalizeRoomNudge("groups", "initial", baseline, generated);
    expect(result.nextMove).toBe(baseline.nextMove);
    expect(result.forNow).toBe(baseline.forNow);
    expect(result.cue).toBe(generated.cue);
  });
  it("never adds required words to arrival orientation", () => {
    expect(personalizeRoomNudge("arrived", "initial", roomFallback("arrived"), roomFallback("touch")).example).toBeNull();
  });
  it("checks added safety context even for predefined situations", () => {
    expect(needsSafetyFallback(roomSafetyContext("groups", "", "Someone is following me"))).toBe(true);
    expect(roomSafetyContext("other", "  I feel awkward  ", "They won't let me leave")).toBe("  I feel awkward  \nThey won't let me leave");
    expect(roomSafetyContext("groups", "I feel unsafe", "")).toBe("");
  });
  it("passes added context and feedback without replacing the selected situation", () => {
    const event = createDemoState().events[0]; if (!event) throw new Error("Missing fixture");
    const context = JSON.parse(roomContext(event, null, "groups", "", "context", 0, 0, null, roomFallback("groups"), "  I’m beside the agenda  ", "unreceptive"));
    expect(context.currentSituation).toBe("Everyone’s already in groups");
    expect(context.addedContext).toBe("  I’m beside the agenda  ");
    expect(context.feedback).toBe("unreceptive");
  });
  it("rejects multiple sentences or lines in optional example words", () => {
    const base = roomFallback("groups");
    expect(roomNudgeSchema.safeParse({ ...base, example: "Hello. What brought you here?" }).success).toBe(false);
    expect(roomNudgeSchema.safeParse({ ...base, example: "Hello\nWhat brought you here?" }).success).toBe(false);
  });
});