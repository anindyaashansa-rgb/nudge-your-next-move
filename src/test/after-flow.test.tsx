import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConversationAfter } from "@/components/nudge/conversation-after";
import { actions, useNudge } from "@/lib/nudge/store";
import { NO_COMMITMENT } from "@/lib/nudge/after-content";
import { DEMO_EVENT_ID, DEMO_STORY } from "@/lib/nudge/demo";
const generate = vi.hoisted(() => vi.fn());
vi.mock("@/lib/nudge/ai.functions", () => ({ aiGenerate: generate }));
vi.mock("@tanstack/react-router", () => ({ Link: () => null }));
const review = { discussed: "AI reliability and your project", theyMentioned: "Interested in seeing the project", commitment: "Send project", possibleNextStep: "Share when ready, if you want to", commitmentEvidence: "", mentionEvidence: "She said she’d like to see it when it’s ready." };
const read = () => JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events[0].conversations[0];
function Page() { const { events, isDemo } = useNudge(); const event = events[0]; const capture = event?.conversations?.[0]; return event && capture ? <ConversationAfter capture={capture} event={event} isDemo={isDemo} onBusy={() => {}} /> : null; }
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
beforeEach(() => { actions.exitDemo(); actions.reset(); const id = actions.addEvent({ name: "Product & AI Community Night", type: "Meetup", confirmed: true }); actions.captureConversation(id, { name: "Lena", note: "We talked about AI reliability and my project. She said she’d like to see it when it’s ready.", connectionStatus: "LinkedIn" }); generate.mockReset(); generate.mockResolvedValue({ ok: true, json: JSON.stringify(review) }); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
async function confirm() { tap("Review conversation"); await screen.findByRole("button", { name: "Looks right" }); expect(read().review).toBeUndefined(); tap("Looks right"); }
it("requires deliberate review, confirmation and Yes; persists edited drafts, while Copy never means done", async () => {
  const original = read(); render(<Page />); expect(generate).not.toHaveBeenCalled();
  await confirm(); expect(read().review.commitment).toBe(NO_COMMITMENT); expect(generate).toHaveBeenCalledTimes(1);
  generate.mockResolvedValue({ ok: true, json: JSON.stringify({ draft: "Hi Lena, nice meeting you. Happy to stay in touch." }) });
  tap("Yes, I’d like to follow up"); await screen.findByLabelText("Follow-up draft");
  fireEvent.change(screen.getByLabelText("Follow-up draft"), { target: { value: "Hi Lena, my edited message." } });
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
  tap("Copy"); await screen.findByRole("button", { name: "Copied" }); expect(read().followUp?.status).not.toBe("done");
  tap("Save draft"); expect(read().followUp).toEqual({ status: "draft_ready", draft: "Hi Lena, my edited message." });
  cleanup(); render(<Page />); tap("View draft"); expect((screen.getByLabelText("Follow-up draft") as HTMLTextAreaElement).value).toBe("Hi Lena, my edited message.");
  tap("Back to conversation"); tap("Mark as done"); expect(read().followUp.status).toBe("done");
  expect(read()).toMatchObject(original);
});
it.each([["Maybe later", "later"], ["No follow-up needed", "no_follow_up"]])("persists %s without generating a draft", async (label, status) => {
  render(<Page />); await confirm(); tap(label); expect(read().followUp.status).toBe(status); expect(generate).toHaveBeenCalledTimes(1);
  cleanup(); render(<Page />); expect(generate).toHaveBeenCalledTimes(1);
  if (status === "no_follow_up") expect(screen.queryByRole("button", { name: "Create follow-up" })).toBeNull();
});
it("keeps edited proposals unconfirmed until Looks right", async () => {
  render(<Page />); tap("Review conversation"); await screen.findByRole("button", { name: "Edit" }); tap("Edit");
  fireEvent.change(screen.getByLabelText("You talked about"), { target: { value: "Only AI reliability" } }); tap("Save changes"); expect(read().review).toBeUndefined(); tap("Looks right"); expect(read().review.discussed).toBe("Only AI reliability");
});
it("preserves notes on review failure and supports a manual draft after drafting failure", async () => {
  const note = read().note; generate.mockResolvedValue({ ok: false, error: "Offline" }); render(<Page />); tap("Review conversation"); await screen.findByRole("button", { name: "Try again" }); expect(read().note).toBe(note); expect(read().review).toBeUndefined();
  generate.mockResolvedValue({ ok: true, json: JSON.stringify(review) }); tap("Try again"); await screen.findByRole("button", { name: "Looks right" }); tap("Looks right");
  generate.mockResolvedValue({ ok: false, error: "Offline" }); tap("Yes, I’d like to follow up"); await screen.findByRole("button", { name: "Write my own" }); tap("Write my own"); expect((screen.getByLabelText("Follow-up draft") as HTMLTextAreaElement).value).toBe(""); expect(read().review).toBeDefined();
});
it("does not confirm stale source notes or write real reviews into demo state", async () => {
  const capture = read(); const eventId = capture.eventId;
  actions.editConversation(eventId, capture.id, "Changed source"); expect(actions.saveConversationReview(eventId, capture.id, { ...review, confirmedAt: 1 }, capture.note, false)).toBe(false);
  actions.startDemo(); expect(actions.updateConversation(eventId, capture.id, { followUp: { status: "done" } }, false)).toBe(false);
  await waitFor(() => expect(read().review).toBeUndefined());
});
it("reviews and saves fixed demo outputs without AI or changing real storage", async () => {
  const original = localStorage.getItem("nudge.v1"); actions.startDemo();
  actions.captureConversation(DEMO_EVENT_ID, { name: "Lena", note: DEMO_STORY.note, connectionStatus: "LinkedIn" });
  render(<Page />); tap("Review conversation"); await screen.findByRole("button", { name: "Looks right" }); tap("Looks right"); tap("Yes, I’d like to follow up"); await screen.findByLabelText("Follow-up draft"); tap("Save draft");
  expect(generate).not.toHaveBeenCalled(); expect(localStorage.getItem("nudge.v1")).toBe(original);
  expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events[0].conversations[0].followUp.status).toBe("draft_ready");
});
it("does not confirm a review when saving fails", async () => {
  render(<Page />); tap("Review conversation"); await screen.findByRole("button", { name: "Looks right" });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Full"); });
  tap("Looks right"); expect(read().review).toBeUndefined(); expect(screen.queryByRole("button", { name: "Yes, I’d like to follow up" })).toBeNull();
});