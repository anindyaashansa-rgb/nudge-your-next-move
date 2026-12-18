import { describe, expect, it } from "vitest";
import { GOALS, INTENTS, NUDGES, STAGES, fallbackIntros, fallbackPrep, professionalContext, replaceChallenge, resolveChallenges, resolveGoal, resolveStage, toggleChallenge, wordCount } from "./content";

describe("networking challenges", () => {
  it("requires at least one selection before continuing", () => {
    expect(resolveChallenges([])).toBeUndefined();
    expect(resolveChallenges(["Starting a conversation"])).toEqual(["Starting a conversation"]);
  });
  it("limits selection to two without silently replacing choices", () => {
    const selected = ["Starting a conversation", "Keeping the conversation going"];
    expect(toggleChallenge(selected, "Joining an existing group")).toEqual(selected);
    expect(resolveChallenges([...selected, "Joining an existing group"])).toBeUndefined();
    expect(resolveChallenges(selected)).toEqual(selected);
  });
  it("allows deselection and deliberate replacement", () => {
    const selected = ["Starting a conversation", "Keeping the conversation going"];
    expect(toggleChallenge(selected, "Starting a conversation")).toEqual(["Keeping the conversation going"]);
    expect(replaceChallenge(selected, "Keeping the conversation going", "Joining an existing group")).toEqual(["Starting a conversation", "Joining an existing group"]);
  });
  it("requires a custom answer for Something else", () => {
    expect(resolveChallenges(["Something else"], "   ")).toBeUndefined();
    expect(resolveChallenges(["Starting a conversation", "Something else"], "  Speaking in a second language  ")).toEqual(["Starting a conversation", "Speaking in a second language"]);
  });
  it("keeps skipped challenges unknown without inferring a difficulty", () => {
    expect(resolveChallenges(null, "Ignored answer")).toBeNull();
  });
  it("rejects invalid or repeated choices", () => {
    expect(resolveChallenges(["Starting a conversation", "Starting a conversation"])).toBeUndefined();
    expect(resolveChallenges(["Introverted"])).toBeUndefined();
  });
});

describe("primary networking goal", () => {
  it("requires a single recognized selection", () => {
    expect(resolveGoal(null)).toBeUndefined();
    expect(resolveGoal("Find collaborators, Explore career opportunities")).toBeUndefined();
    expect(resolveGoal("Unknown outcome")).toBeUndefined();
    expect(GOALS).toHaveLength(7);
    expect(GOALS).not.toContain("Feel more comfortable networking");
  });
  it("accepts each main networking outcome", () => {
    for (const goal of ["Understand the local professional scene", "Meet peers in my field", "Explore career opportunities", "Get advice or mentorship", "Find collaborators", "Share what I’m building"]) {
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
    expect(fallbackIntros({ stage: null, industry: "Tech / Software" })[0]).toBe("I'm here to meet people around tech, and I've been getting more interested in where it's heading.");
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

import { cityOptions, searchCities as _sc } from "./content";
describe("searchCities", () => {
  it("finds Warsaw, Poland", () => { expect(_sc("wars")[0]).toBe("Warsaw, Poland"); });
  it("returns nothing for empty query", () => { expect(_sc("  ")).toEqual([]); });
});

describe("city selection", () => {
  it("allows selecting a city outside the starter list", () => {
    expect(cityOptions("  Łowicz, Poland  ")).toEqual(["Łowicz, Poland"]);
  });
  it("keeps a typed city selectable even when starter suggestions match", () => {
    expect(cityOptions("York")).toContain("New York, United States");
    expect(cityOptions("York")).toContain("York");
  });
  it("does not duplicate an exact starter city regardless of case", () => {
    expect(cityOptions("warsaw, poland")).toEqual(["Warsaw, Poland"]);
  });
  it("does not allow selecting a blank city", () => {
    expect(cityOptions("   ")).toEqual([]);
  });
});

import { aimForIntention as aimRule } from "./content";
describe("aimForIntention", () => {
  it("maps field intention to one field-specific conversation, no quotas", () => {
    expect(aimRule("Meet people in my field", "Product")).toBe("Have one conversation with someone in product and learn what they're working on.");
  });
  it("falls back to a generic single conversation for unknown intentions", () => {
    expect(aimRule(undefined)).toBe("Have one genuine conversation and learn one thing you didn't know before.");
  });
});

describe("12-hour AM/PM agenda & clock-range parsing", () => {
  it("never mistakes a 12-hour time range like '6:30 pm - 9:30 pm' for a talk titled 'pm' by speaker '9:30 pm'", () => {
    const prep = fallbackPrep(
      {
        stage: "Working professional",
        industry: "Product",
        specialty: "AI",
        location: "Warsaw, Poland",
        goal: "Meet people in my field",
        feeling: "Fine once started",
        intro: "",
      },
      "Meetup",
      {
        name: "Warsaw AI Builders Night",
        topic: "AI Agents; Product Growth",
        venue: "CIC Warsaw, Chmielna 73, Warsaw",
        sourceText: [
          "Warsaw AI Builders Night",
          "Thursday, December 18",
          "6:30 pm - 9:30 pm",
          "CIC Warsaw, Chmielna 73, Warsaw",
          "6:30 pm - 7:00 pm Doors open & drinks",
          "7:00 pm - 7:35 pm: Shipping Reliable AI Agents — Anna Nowak, Head of Product, FlowAI",
          "7:35 pm - 9:30 pm Open networking",
        ].join("\n"),
      },
    );
    expect(prep.knowBefore?.some((b) => b.includes("“pm”") || b.startsWith("9:30"))).toBe(false);
    expect(prep.knowBefore?.[0]).toBe("Anna Nowak: “Shipping Reliable AI Agents”");
    expect(prep.keepGoing.some((q) => q.startsWith("9:30"))).toBe(false);
    expect(prep.keepGoing[1]).toContain("Anna,");
  });
});
