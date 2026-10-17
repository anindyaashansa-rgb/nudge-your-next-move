import { describe, expect, it } from "vitest";
import { INTENTS, NUDGES, fallbackPrep, wordCount } from "./content";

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
