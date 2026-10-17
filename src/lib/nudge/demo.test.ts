import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createDemoState, DEMO_EVENT_ID, DEMO_GROUP_NUDGES, DEMO_SMALLER_GROUP, DEMO_STORY } from "./demo";
import { actions, useNudge } from "./store";
import { NUDGES, smallerNudge } from "./content";

describe("judging demo", () => {
  it("loads the requested fictional profile", () => {
    expect(createDemoState().profile).toMatchObject({
      stage: "In transition", industry: "Product", exploring: "AI & Data",
      goal: "Explore jobs & career opportunities", location: "Warsaw, Poland",
      challenges: ["Joining an existing group", "Following up afterward"],
    });
  });
  it("opens one confirmed fictional event with two event-specific questions", () => {
    const state = createDemoState();
    expect(state.activeEventId).toBe(DEMO_EVENT_ID);
    expect(state.events).toHaveLength(1);
    expect(state.events[0]).toMatchObject({ name: "Product & AI Community Night", isSample: true, confirmed: true });
    expect(state.events[0]?.prep?.keepGoing).toHaveLength(2);
  });
  it("keeps real data hidden and unchanged during demo updates and restores it on exit", () => {
    actions.exitDemo();
    actions.reset();
    const sampleProfile = createDemoState().profile;
    if (!sampleProfile) throw new Error("Missing fixture profile");
    const real = { ...sampleProfile, stage: "Working professional", industry: "Healthcare" };
    actions.setProfile(real);
    const realId = actions.addEvent({ name: "Private real event", type: "Meetup" });
    const original = localStorage.getItem("nudge.v1");
    const { result, unmount } = renderHook(() => useNudge());
    act(() => { actions.startDemo(); });
    expect(result.current.isDemo).toBe(true);
    expect(result.current.events.some((event) => event.id === realId)).toBe(false);
    act(() => { actions.updateEvent(DEMO_EVENT_ID, { steps: 3 }); });
    expect(localStorage.getItem("nudge.v1")).toBe(original);
    expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events[0].steps).toBe(3);
    act(() => { actions.exitDemo(); });
    expect(result.current.isDemo).toBe(false);
    expect(result.current.events[0]?.name).toBe("Private real event");
    expect(result.current.profile?.industry).toBe("Healthcare");
    expect(sessionStorage.getItem("nudge.demo.v1")).toBeNull();
    expect(localStorage.getItem("nudge.v1")).toBe(original);
    unmount();
    actions.reset();
  });
  it("restarts demo without accumulating events or progress", () => {
    actions.startDemo();
    actions.updateEvent(DEMO_EVENT_ID, { steps: 5 });
    actions.startDemo();
    expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events).toHaveLength(1);
    expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events[0].steps).toBe(0);
    actions.exitDemo();
  });
  it("offers an observation-only smaller step without requiring speech", () => {
    expect(smallerNudge("join").words).toBe("");
    expect(smallerNudge("join").action).toContain("don't need to approach");
  });
  it("offers a break without adding progress", () => {
    expect(NUDGES["break"]?.[0]?.action).toContain("return when you're ready, or leave");
    expect(createDemoState().events[0]?.steps).toBe(0);
  });
  it("keeps Maya’s five-part preparation coherent with the event topics", () => {
    expect(createDemoState().profile?.intro).toBe(DEMO_STORY.intro);
    expect(createDemoState().events[0]?.topic).toBe("Product; AI; Startups");
    expect(createDemoState().events[0]?.prep?.openers).toEqual([DEMO_STORY.opener]);
    expect(DEMO_STORY.questions).toHaveLength(2);
  });
  it("reduces the recommended scenario to presence without requiring approach", () => {
    expect(DEMO_SMALLER_GROUP.action).toContain("don’t need to approach anyone yet");
    expect(DEMO_SMALLER_GROUP.why).toBe("Just get comfortable in the space.");
    expect(DEMO_SMALLER_GROUP.action).not.toBe(DEMO_GROUP_NUDGES[0]?.action);
  });
  it("keeps each recommended nudge under 80 words", () => {
    for (const card of [...DEMO_GROUP_NUDGES, DEMO_SMALLER_GROUP]) expect(`${card.action} ${card.words} ${card.why}`.split(/\s+/).length).toBeLessThan(80);
  });
  it("does not convert Lena’s interest into Maya’s promise", () => {
    expect(DEMO_STORY.commitment).toBe("No explicit promise recorded.");
    expect(DEMO_STORY.draft.toLowerCase()).not.toContain("as promised");
    expect(DEMO_STORY.draft).toContain("happy to share it once it’s ready");
  });
  it("persists edited drafts and reflection approval only in demo storage", () => {
    actions.exitDemo();
    const original = localStorage.getItem("nudge.v1");
    actions.startDemo();
    actions.updateEvent(DEMO_EVENT_ID, { demoFollowUp: "My edited draft", demoReflectionApproved: true });
    const event = JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events[0];
    expect(event.demoFollowUp).toBe("My edited draft");
    expect(event.demoReflectionApproved).toBe(true);
    expect(localStorage.getItem("nudge.v1")).toBe(original);
    actions.exitDemo();
  });
});