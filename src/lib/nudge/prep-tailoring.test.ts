import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { actions, useNudge } from "./store";
import { fallbackPrep } from "./content";
import { mergeTailoredPrep } from "./prep-tailoring";

afterEach(() => { actions.exitDemo(); actions.reset(); });

function setup() {
  actions.exitDemo();
  actions.reset();
  const base = fallbackPrep(null, "Meetup");
  const id = actions.addEvent({ name: "User event", type: "Meetup", prep: base });
  const token = actions.beginPrepTailoring(id, base);
  return { base, id, token };
}

describe("late prep personalization", () => {
  it("preserves the confirmed intro when AI finishes", () => {
    const { base, id, token } = setup();
    actions.editPrep(id, { anchors: ["I work in climate research."] });
    actions.completePrepTailoring(id, token, { ...base, anchors: ["Generated answer"], openers: ["Tailored opener"] });
    const event = JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events[0];
    expect(event.prep.anchors).toEqual(["I work in climate research."]);
    expect(event.prep.openers).toEqual(["Tailored opener"]);
  });
  it("preserves a chosen aim even when it matches the original fallback", () => {
    const { base, id, token } = setup();
    actions.editPrep(id, { goalTonight: base.goalTonight ?? "" }, { eventGoal: "Meet someone in my field" });
    actions.completePrepTailoring(id, token, { ...base, goalTonight: "AI aim" });
    const event = JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events[0];
    expect(event.prep.goalTonight).toBe(base.goalTonight);
    expect(event.eventGoal).toBe("Meet someone in my field");
  });
  it("leaves usable fallback intact on failure", () => {
    const { base, id, token } = setup();
    expect(actions.completePrepTailoring(id, token, null)).toBe(false);
    expect(JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events[0].prep).toEqual(base);
  });
  it("does not resurrect a deleted event", () => {
    const { base, id, token } = setup();
    actions.deleteEvent(id);
    expect(actions.completePrepTailoring(id, token, base)).toBe(false);
    expect(JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events).toEqual([]);
  });
  it("does not update real or demo data after switching into demo", () => {
    const { base, id, token } = setup();
    const real = localStorage.getItem("nudge.v1");
    actions.startDemo();
    const demo = sessionStorage.getItem("nudge.demo.v1");
    expect(actions.completePrepTailoring(id, token, { ...base, anchors: ["Late AI"] })).toBe(false);
    expect(localStorage.getItem("nudge.v1")).toBe(real);
    expect(sessionStorage.getItem("nudge.demo.v1")).toBe(demo);
  });
  it("merges only unchanged generated fields and retains saved unrelated data", () => {
    const base = fallbackPrep(null, "Meetup");
    expect(mergeTailoredPrep({ ...base, anchors: ["Saved answer"] }, base, { anchors: ["AI"], openers: ["New opener"] }, new Set())).toMatchObject({ anchors: ["Saved answer"], openers: ["New opener"] });
  });
  it("ignores stale request tokens", () => {
    const { base, id, token } = setup();
    const latest = actions.beginPrepTailoring(id, base);
    expect(actions.completePrepTailoring(id, token, { ...base, anchors: ["Stale"] })).toBe(false);
    expect(actions.completePrepTailoring(id, latest, { ...base, anchors: ["Latest"] })).toBe(true);
    const { result, unmount } = renderHook(() => useNudge());
    expect(result.current.events[0]?.prep?.anchors).toEqual(["Latest"]);
    unmount();
  });
});