import { describe, expect, it } from "vitest";
import { afterContext, NO_COMMITMENT, NO_MENTION, validateDraft, validateReview } from "./after-content";
const proposed = { discussed: "AI reliability, fintech product, and your project", theyMentioned: "Interested in seeing the project when ready", commitment: "Send the project", possibleNextStep: "Share the project when ready, if you want to", commitmentEvidence: "", mentionEvidence: "She said she’d like to see it when it’s ready." };
describe("After grounding", () => {
  it("never converts Lena's interest into a user commitment", () => {
    const note = "Lena works around fintech product. We talked about AI reliability and my project. She said she’d like to see it when it’s ready.";
    expect(validateReview({ ...proposed, commitmentEvidence: "She said she’d like to see it when it’s ready." }, note).commitment).toBe(NO_COMMITMENT);
  });
  it("keeps Adam's explicitly recorded promise and deadline", () => {
    const note = "Met Adam. We discussed payments infrastructure. I told him I’d send the article tomorrow.";
    expect(validateReview({ ...proposed, commitment: "Send the article tomorrow", commitmentEvidence: "I told him I’d send the article tomorrow." }, note).commitment).toBe("Send the article tomorrow");
  });
  it("rejects invented evidence and unattributed offers", () => {
    const result = validateReview({ ...proposed, commitmentEvidence: "I promised to send the project", mentionEvidence: "She offered a referral" }, "We talked about roles.");
    expect(result.commitment).toBe(NO_COMMITMENT); expect(result.theyMentioned).toBe(NO_MENTION);
  });
  it("does not allow a draft to manufacture a promise", () => {
    expect(() => validateDraft({ draft: "Hi Lena, as promised, I'll send the project." }, { ...proposed, commitment: NO_COMMITMENT })).toThrow();
  });
  it("excludes profile and unconfirmed event facts from inputs", () => {
    const capture = { id: "c", eventId: "e", name: "Lena", note: "My note", capturedAt: 1, connectionStatus: null };
    const context = JSON.parse(afterContext(capture, { id: "e", name: "Guessed event", type: "Other", steps: 0, createdAt: 1, sourceText: "private source" }));
    expect(context).toEqual({ name: "Lena", note: "My note", event: {} });
  });
});