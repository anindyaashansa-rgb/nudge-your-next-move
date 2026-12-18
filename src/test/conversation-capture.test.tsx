import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { actions } from "@/lib/nudge/store";
import { DEMO_EVENT_ID } from "@/lib/nudge/demo";
import { validCapture } from "@/lib/nudge/conversation-capture";

const params = vi.hoisted(() => ({ id: "" }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useParams: () => params }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
  useNavigate: () => vi.fn(),
  useRouterState: ({ select }: { select: (state: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: `/room/${params.id}` } }),
}));
vi.mock("@/lib/nudge/ai.functions", () => ({ aiGenerate: vi.fn(async () => ({ ok: false, error: "Using a ready-made nudge." })) }));
import { aiGenerate } from "@/lib/nudge/ai.functions";
import { Route } from "@/routes/room.$id";

const Room = Route.options.component as ComponentType;
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const rawNote = "  Lena, fintech product. She’d like to see my project when ready.\nNo promise from me.  ";
const input = { name: "Lena", note: rawNote, connectionStatus: null };
beforeEach(() => {
  actions.exitDemo(); actions.reset(); vi.clearAllMocks();
  params.id = actions.addEvent({ name: "Product & AI Community Night", type: "Meetup", confirmed: true, language: "English" });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); actions.exitDemo(); actions.reset(); });

describe("raw conversation capture rules", () => {
  it("requires only a nonblank name and rough note", () => {
    expect(validCapture(input)).toBe(true);
    expect(validCapture({ ...input, name: " " })).toBe(false);
    expect(validCapture({ ...input, note: "\n " })).toBe(false);
  });
  it.each(["LinkedIn", "Other", "Not yet"] as const)("accepts optional connection status %s", (connectionStatus) => {
    expect(validCapture({ ...input, connectionStatus })).toBe(true);
  });
  it("attaches the event and timestamp while preserving the exact informal note without inferred promises", () => {
    vi.spyOn(Date, "now").mockReturnValue(1792280760000);
    const other = actions.addEvent({ name: "Another event", type: "Meetup" });
    expect(actions.captureConversation(params.id, input)).toBe(true);
    expect(actions.captureConversation(params.id, { ...input, name: "D" })).toBe(true);
    const events = JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events;
    expect(events.find((event: { id: string }) => event.id === params.id).conversations).toEqual([
      expect.objectContaining({ eventId: params.id, name: "Lena", note: rawNote, connectionStatus: null, capturedAt: 1792280760000 }),
      expect.objectContaining({ eventId: params.id, name: "D" }),
    ]);
    expect(events.find((event: { id: string }) => event.id === other).conversations).toBeUndefined();
  });
  it("rejects missing events and blank input without modifying storage", () => {
    const before = localStorage.getItem("nudge.v1");
    expect(actions.captureConversation("missing", input)).toBe(false);
    expect(actions.captureConversation(params.id, { ...input, note: " " })).toBe(false);
    expect(localStorage.getItem("nudge.v1")).toBe(before);
  });
  it("isolates demo notes and clears them on restart without touching real captures", () => {
    actions.captureConversation(params.id, input);
    const before = localStorage.getItem("nudge.v1");
    actions.startDemo();
    expect(actions.captureConversation(DEMO_EVENT_ID, input)).toBe(true);
    expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events[0].conversations[0].note).toBe(rawNote);
    expect(localStorage.getItem("nudge.v1")).toBe(before);
    actions.startDemo();
    expect(JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}").events[0].conversations).toBeUndefined();
    actions.exitDemo();
    expect(localStorage.getItem("nudge.v1")).toBe(before);
  });
});

describe("conversation capture entries and event return", () => {
  it.each(["main screen", "worked", "stay in touch"])("captures through %s without making an AI request during capture", async (path) => {
    render(<Room />);
    if (path === "worked") { tap("I want a natural way to start a conversation"); tap("I tried it"); tap("It worked"); }
    if (path === "stay in touch") tap("I want to wrap up or stay in touch");
    const calls = vi.mocked(aiGenerate).mock.calls.length;
    tap("Record a conversation");
    fireEvent.change(screen.getByLabelText("Who did you meet?"), { target: { value: "Lena" } });
    fireEvent.change(screen.getByLabelText("What do you want to remember?"), { target: { value: rawNote } });
    if (path === "main screen") tap("LinkedIn");
    await act(async () => tap("Save and get back to the event"));
    const capture = JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events[0].conversations[0];
    expect(capture.eventId).toBe(params.id);
    expect(capture.connectionStatus).toBe(path === "main screen" ? "LinkedIn" : null);
    expect(capture.note).toBe(rawNote);
    expect(vi.mocked(aiGenerate).mock.calls.length).toBe(calls);
    tap("Record another conversation");
    expect((screen.getByLabelText("Who did you meet?") as HTMLInputElement).value).toBe("");
    tap("Back to the event");
    expect(screen.getByRole("button", { name: "I just arrived or I’m on my own" })).toBeTruthy();
  });
  it("does not expose capture on an unrelated nudge", async () => {
    render(<Room />);
    await act(async () => tap("I just arrived or I’m on my own"));
    expect(screen.queryByRole("button", { name: "Record a conversation" })).toBeNull();
  });
  it("keeps the note available and does not confirm a failed device save", () => {
    render(<Room />); tap("Record a conversation");
    fireEvent.change(screen.getByLabelText("Who did you meet?"), { target: { value: "Lena" } });
    fireEvent.change(screen.getByLabelText("What do you want to remember?"), { target: { value: rawNote } });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage full"); });
    tap("Save and get back to the event");
    expect((screen.getByLabelText("What do you want to remember?") as HTMLTextAreaElement).value).toBe(rawNote);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Record another conversation" })).toBeNull();
  });
});