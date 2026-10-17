import { describe, expect, it } from "vitest";
import { EMPTY_EVENT, SAMPLE_EVENT, confirmedEvent, eventSource, normalizeEventFacts, screenshotError } from "./event-input";

const extracted = { name: "Community Night", dateText: null, venue: null, topic: "AI", language: null, format: null, languageEvidence: null, formatEvidence: null };

describe("event intake facts", () => {
  it("preserves a URL without treating it as retrieved event information", () => {
    expect(eventSource("https://lu.ma/community")).toEqual({ sourceUrl: "https://lu.ma/community", details: "" });
  });
  it("can separate supplied details from an unread URL", () => {
    expect(eventSource("https://lu.ma/community\nCommunity Night").details).toBe("Community Night");
  });
  it("keeps missing date and venue empty rather than fabricating facts", () => {
    expect(normalizeEventFacts(extracted)).toEqual({ ...EMPTY_EVENT, name: "Community Night", topic: "AI" });
  });
  it("does not infer language from the source text language", () => {
    expect(normalizeEventFacts({ ...extracted, language: "English" }, "Community Night").language).toBe("");
  });
  it("requires evidence from the supplied text for event language", () => {
    expect(normalizeEventFacts({ ...extracted, language: "English", languageEvidence: "Language: English" }, "Language: English").language).toBe("English");
    expect(normalizeEventFacts({ ...extracted, language: "English", languageEvidence: "Language: English" }, "Community Night").language).toBe("");
  });
  it("does not assume event format without evidence", () => {
    expect(normalizeEventFacts({ ...extracted, format: "Networking" }, "Community Night").format).toBe("");
  });
  it("requires a title and stores only the reviewed values with confirmation", () => {
    expect(confirmedEvent(EMPTY_EVENT, {})).toBeUndefined();
    const edited = { ...EMPTY_EVENT, name: "My edited title", dateText: "Tomorrow evening" };
    expect(confirmedEvent(edited, { sourceUrl: "https://lu.ma/community" })).toMatchObject({ name: "My edited title", dateText: "Tomorrow evening", confirmed: true, sourceUrl: "https://lu.ma/community", type: "Other" });
    expect(confirmedEvent(edited, {})).not.toHaveProperty("date");
  });
  it("marks the single fictional sample as sample data when confirmed", () => {
    expect(confirmedEvent(SAMPLE_EVENT, { isSample: true })).toMatchObject({ name: "Product & AI Community Night", isSample: true, confirmed: true });
  });
  it("rejects empty, oversized, and unsupported screenshots", () => {
    expect(screenshotError({ type: "image/png", size: 1000 })).toBeNull();
    expect(screenshotError({ type: "image/png", size: 0 })).not.toBeNull();
    expect(screenshotError({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).not.toBeNull();
    expect(screenshotError({ type: "image/heic", size: 1000 })).not.toBeNull();
  });
});