import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { canonicalDemoState, createDemoState, DEMO_EVENT_ID, DEMO_GROUP_NUDGES, DEMO_SMALLER_GROUP, DEMO_STORY, demoEventTiming, demoGroupNudge } from "./demo";
import { eventSection } from "./events-list";
import { actions, useNudge } from "./store";
import { NUDGES, smallerNudge } from "./content";

describe("judging demo", () => {
  it("uses dynamic upcoming/today confirmed timing and canonical venue so the demo event is never Past", () => {
    const fixedAfternoon = new Date(2026, 11, 18, 15, 0, 0);
    const created = createDemoState(fixedAfternoon).events[0]!;
    expect(created).toMatchObject({
      dateText: "18 December 2026 · 17:30–21:00",
      startDateTime: "2026-12-18T17:30",
      endDateTime: "2026-12-18T21:00",
      venue: "CIC Warsaw, Varso Place, Chmielna 73, Warsaw",
      language: "English",
      timingVersion: 1,
    });
    expect(eventSection(created, fixedAfternoon)).toBe("Today");

    const lateNight = new Date(2026, 11, 18, 22, 15, 0);
    const afterNinePm = createDemoState(lateNight).events[0]!;
    expect(afterNinePm.startDateTime).toBe("2026-12-19T17:30");
    expect(eventSection(afterNinePm, lateNight)).toBe("Upcoming");
  });
  it("provides the complete fictional speaker and agenda evidence", () => {
    const source = createDemoState().events[0]?.sourceText;
    for (const fact of ["17:30–18:00 Registration and welcome drinks", "18:00–18:10 Opening remarks", "18:10–18:40 From AI Prototype to Production", "Marta Kowalska, Head of Product, Nova Labs", "18:40–19:10 Building AI Products People Can Trust", "Daniel Meyer, AI Product Lead, Flowbit", "19:10–19:30 Q&A", "19:30–21:00 Open networking"]) expect(source).toContain(fact);
  });
  it("updates old demo facts without losing saved demo progress", () => {
    const state = createDemoState();
    const event = state.events[0];
    if (!event) throw new Error("Missing demo");
    event.dateText = "22 October 2026";
    event.venue = "Studio Nowa";
    event.demoFollowUp = "Edited by judge";
    event.demoReflectionApproved = true;
    event.steps = 3;
    const expectedTiming = demoEventTiming();
    expect(canonicalDemoState(state).events[0]).toMatchObject({ dateText: expectedTiming.dateText, demoFollowUp: "Edited by judge", demoReflectionApproved: true, steps: 3 });
  });
  it("loads the requested fictional profile", () => {
    expect(createDemoState().profile).toMatchObject({
      stage: "In transition", industry: "Product", specialty: "Fintech", placeTenure: "Just getting started",
      goal: "Explore career opportunities", location: "Warsaw, Poland",
      challenges: ["Joining an existing group", "Following up and staying in touch"],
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
  it("keeps guided progress, profile, prep and review edits on reload normalization", () => {
    const state = createDemoState();
    const event = state.events[0];
    if (!state.profile || !event?.prep) throw new Error("Missing fixture");
    state.profile.specialty = "Healthcare";
    state.demoJourney = { mode: "explore", onboardingStep: 4, followUp: "later" };
    event.prep.anchors = ["Judge edited intro"];
    event.demoReview = { discussed: "Changed topic", interest: "No interest", commitment: "None", nextStep: "None" };
    const restored = canonicalDemoState(JSON.parse(JSON.stringify(state)));
    expect(restored.profile?.specialty).toBe("Healthcare");
    expect(restored.demoJourney).toEqual({ mode: "explore", onboardingStep: 4, followUp: "later" });
    expect(restored.events[0]?.prep?.anchors).toEqual(["Judge edited intro"]);
    expect(restored.events[0]?.demoReview?.discussed).toBe("Changed topic");
  });
  it("rejects guided state changes outside demo", () => {
    actions.exitDemo();
    const original = localStorage.getItem("nudge.v1");
    expect(actions.updateDemoJourney({ mode: "explore" })).toBe(false);
    expect(localStorage.getItem("nudge.v1")).toBe(original);
  });
  it("uses speech-free smaller steps and distinct strategies", () => {
    expect(demoGroupNudge(1, 0).example).toBeNull();
    expect(demoGroupNudge(2, 0).example).toBeNull();
    expect(demoGroupNudge(0, 1).nextMove).not.toBe(demoGroupNudge(0, 0).nextMove);
  });
  it("restarts demo without accumulating events or progress", () => {
    actions.startDemo();
    actions.updateEvent(DEMO_EVENT_ID, { steps: 5, demoFollowUp: "Edited", demoReview: { discussed: "Edited", interest: "Edited", commitment: "Edited", nextStep: "Edited" } });
    actions.captureConversation(DEMO_EVENT_ID, { name: "Lena", note: "Edited", connectionStatus: "LinkedIn" });
    actions.updateDemoJourney({ mode: "explore", onboardingStep: 4, followUp: "no" });
    actions.startDemo();
    expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events).toHaveLength(1);
    expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events[0].steps).toBe(0);
    const restarted = JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}");
    expect(restarted.demoJourney).toEqual({ mode: "guided", onboardingStep: 0 });
    expect(restarted.events[0].conversations).toBeUndefined();
    expect(restarted.events[0].demoReview).toBeUndefined();
    expect(restarted.events[0].demoFollowUp).toBeUndefined();
    expect(restarted.profile.specialty).toBe("Fintech");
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
    expect(createDemoState().events[0]?.topic).toBe("AI Product; Reliability; Responsible AI");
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
    expect(DEMO_STORY.commitment).toBe("No explicit commitment recorded.");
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