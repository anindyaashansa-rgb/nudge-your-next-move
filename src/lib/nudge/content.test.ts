import { describe, expect, it } from "vitest";
import { GOALS, INTENTS, NUDGES, STAGES, fallbackIntros, fallbackPrep, professionalContext, resolveGoal, resolveStage, wordCount } from "./content";

describe("primary networking goal", () => {
  it("requires a single recognized selection", () => {
    expect(resolveGoal(null)).toBeUndefined();
    expect(resolveGoal("Find collaborators or project partners, Explore jobs and career opportunities")).toBeUndefined();
    expect(resolveGoal("Unknown outcome")).toBeUndefined();
    expect(GOALS).toHaveLength(8);
  });
  it("accepts each main networking outcome", () => {
    for (const goal of ["Understand the local professional scene", "Build relationships with peers", "Explore jobs and career opportunities", "Get advice from experienced people", "Find collaborators or project partners", "Share and discuss what I’m building", "Feel more comfortable networking"]) {
      expect(resolveGoal(goal, "Ignored custom answer")).toBe(goal);
    }
  });
  it("requires a nonblank answer for Something else and saves the answer", () => {
    expect(resolveGoal("Something else")).toBeUndefined();
    expect(resolveGoal("Something else", "   ")).toBeUndefined();
    expect(resolveGoal("Something else", "  Find a research partner  ")).toBe("Find a research partner");
  });
});

describe("professional situation", () => {
  it("requires selection before continuing", () => {
    expect(resolveStage(undefined)).toBeUndefined();
  });
  it("accepts a single selected professional situation", () => {
    for (const stage of STAGES.filter((s) => s !== "Other")) expect(resolveStage(stage)).toBe(stage);
  });
  it("requires a short answer for Other", () => {
    expect(resolveStage("Other", "   ")).toBeUndefined();
    expect(resolveStage("Other", "  Researcher  ")).toBe("Researcher");
  });
  it("stores skipped situation as null", () => {
    expect(resolveStage(null, "Researcher")).toBeNull();
  });
  it("does not infer a situation for skipped profiles", () => {
    expect(fallbackIntros({ stage: null, industry: "Tech / Software" })[0]).toBe("I'm here to meet people, and I'm really interested in tech.");
    expect(professionalContext(null)).toContain("Do not infer or invent");
  });
  it("supports event preparation after skipping", () => {
    const prep = fallbackPrep({ stage: null, industry: "Tech / Software", goal: "Meet peers in similar roles", feeling: "I find it hard to start conversations", intro: "I'm interested in tech." }, "Mixer");
    expect(prep.anchors[0]).toBe("I'm interested in tech.");
    expect(prep.openers).toHaveLength(3);
  });
});

describe("guardrail: suggested phrases stay under 20 words", () => {
  it("all built-in phrases are under 20 words", () => {
    const prep = fallbackPrep(null, "Mixer");
    const all = [
      ...Object.values(NUDGES).flat().map((n) => n.words),
      ...INTENTS.flatMap((i) => i.phrases),
      ...prep.openers, ...prep.keepGoing, prep.exit,
    ];
    for (const p of all) expect(wordCount(p), p).toBeLessThan(20);
  });
});
