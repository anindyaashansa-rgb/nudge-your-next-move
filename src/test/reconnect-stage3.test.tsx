import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const params = vi.hoisted(() => ({ id: "" }));
const navigate = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useParams: () => params, useSearch: () => ({}) }),
  Link: ({ children, to }: { children: ReactNode; to?: string }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) =>
    select({ location: { pathname: `/people/${params.id}` } }),
}));

const mockAi = vi.hoisted(() => vi.fn());
vi.mock("@/lib/nudge/ai.functions", () => ({ aiGenerate: mockAi }));

import { actions } from "@/lib/nudge/store";
import { localOffsetDate } from "@/lib/nudge/relationship-follow-up";
import type { NudgeState } from "@/lib/nudge/types";
import { Route as ConversationsRoute } from "@/routes/conversations";
import { Route as PersonRoute } from "@/routes/people.$id";

const PeoplePage = ConversationsRoute.options.component as ComponentType;
const PersonPage = PersonRoute.options.component as ComponentType;
const read = (): NudgeState => JSON.parse(localStorage.getItem("nudge.v1") ?? "{}");

beforeEach(() => {
  actions.exitDemo();
  actions.reset();
  navigate.mockClear();
  mockAi.mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  actions.exitDemo();
  actions.reset();
});

describe("Stage 3 — Follow-up intent, Not-yet LinkedIn bridge, natural grounded drafts, and explicit outcomes", () => {
  it("captures optional 'Want to follow up?' intent (Yes vs No need) and shows follow-up status on People", () => {
    render(<PeoplePage />);
    fireEvent.click(screen.getByRole("button", { name: /Record a conversation/i }));
    fireEvent.change(screen.getByLabelText("Who did you meet?"), { target: { value: "Kasia" } });
    fireEvent.change(screen.getByLabelText("New interaction note"), { target: { value: "Great chat about PSD3." } });
    fireEvent.click(screen.getByRole("button", { name: "Not yet" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    fireEvent.click(screen.getByRole("button", { name: "Save conversation" }));

    const kasia = read().people?.[0];
    expect(kasia?.followUp).toMatchObject({ status: "later", dueDate: localOffsetDate(2) });

    cleanup();
    render(<PeoplePage />);
    expect(screen.getByText(`Follow-up · ${localOffsetDate(2)}`)).toBeTruthy();
  });

  it("shows LinkedIn search & 1-tap Mark connected when Not yet connected, sizes invite draft under 280 chars, and never marks Copy as sent", async () => {
    const eventId = actions.addEvent({ name: "Warsaw FinTech Night", type: "Meetup", confirmed: true });
    params.id = actions.recordPersonConversation(
      {
        name: "Anna Kowalska",
        note: "We talked about cross-border payments. I promised to send my PSD3 summary next week.",
        connectionStatus: "Not yet",
      },
      false,
      eventId,
      { role: "Product Lead", company: "Stripe" },
    );

    render(<PersonPage />);
    // Honest empty reason message before any reason is confirmed
    expect(screen.getByText("No confirmed reason to follow up yet")).toBeTruthy();

    // LinkedIn search bridge pre-fills Name + Company + Role
    const linkedInLink = screen.getByRole("link", { name: /Find on LinkedIn/i });
    expect(linkedInLink.getAttribute("href")).toContain("linkedin.com/search/results/people/");
    expect(linkedInLink.getAttribute("href")).toContain("Anna%20Kowalska%20Stripe%20Product%20Lead");

    // Approve one commitment and reject an unrelated suggestion
    const capture = read().events[0]?.conversations?.[0];
    if (!capture) throw new Error("Missing capture");
    act(() => {
      actions.addMemory(
        params.id,
        capture.id,
        capture.note,
        "Send Anna Kowalska your PSD3 summary next week.",
        "commitment",
        "inference",
        false,
        "I promised to send my PSD3 summary next week.",
      );
      const memId = read().people?.[0]?.memory.find((m) => m.category === "commitment")?.id;
      if (!memId) throw new Error("Missing memory item");
      actions.decideMemory(params.id, memId, "approved", "Send Anna Kowalska your PSD3 summary next week.", false);
    });

    cleanup();
    render(<PersonPage />);

    // While Not yet connected, drafts a short LinkedIn invite note in natural first-person English
    fireEvent.click(screen.getByRole("button", { name: /Draft short connection note/i }));
    const inviteArea = screen.getByLabelText("Relationship draft") as HTMLTextAreaElement;
    expect(inviteArea.value.length).toBeLessThanOrEqual(280);
    expect(inviteArea.value).toContain("Hi Anna");
    expect(inviteArea.value).toContain("share my PSD3 summary next week");
    expect(inviteArea.value).not.toContain("Send Anna Kowalska your");

    // 1-tap Mark connected on LinkedIn -> switches to full follow-up draft mode
    fireEvent.click(screen.getByRole("button", { name: /Connected on LinkedIn/i }));
    expect(read().events[0]?.conversations?.[0]?.connectionStatus).toBe("LinkedIn");

    fireEvent.click(screen.getByRole("button", { name: /Regenerate draft/i }));
    const fullDraft = (screen.getByLabelText("Relationship draft") as HTMLTextAreaElement).value;
    expect(fullDraft).toContain("Warsaw FinTech Night");
    expect(fullDraft).toContain("As promised, I wanted to follow up and share my PSD3 summary next week.");

    // Copying NEVER marks message as sent
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await screen.findByRole("button", { name: "Copied" });
    expect(read().people?.[0]?.followUp?.status).toBe("draft_ready");
    expect(read().people?.[0]?.followUp?.outcomes).toHaveLength(0);

    // Explicit user confirmation records sent & commitment completed
    fireEvent.click(screen.getByRole("button", { name: "Mark message sent" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(read().people?.[0]?.followUp?.status).toBe("sent");

    fireEvent.click(screen.getByRole("button", { name: "Mark commitment done" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(read().people?.[0]?.followUp?.outcomes.map((o) => o.kind)).toEqual(["sent", "commitment_completed"]);
  });

  it("upgrades Create draft with Live AI using confirmed context while blocking hallucinated promises when no commitment exists", async () => {
    const eventId = actions.addEvent({ name: "Warsaw Product Night", type: "Meetup", confirmed: true, topic: "Payments; AI" });
    params.id = actions.recordPersonConversation(
      {
        name: "Lena",
        note: "We talked about AI reliability. She said she’d like to see my project when ready.",
        connectionStatus: "LinkedIn",
      },
      false,
      eventId,
      { role: "Fintech PM" },
    );
    const capture = read().events[0]?.conversations?.[0];
    if (!capture) throw new Error("Missing capture");
    act(() => {
      actions.addMemory(
        params.id,
        capture.id,
        capture.note,
        "Ask whether Lena would still like to see the project when ready.",
        "reason",
        "inference",
        false,
        "She said she’d like to see my project when ready.",
      );
      const memId = read().people?.[0]?.memory.find((m) => m.category === "reason")?.id;
      if (!memId) throw new Error("Missing memory item");
      actions.decideMemory(params.id, memId, "approved", "Ask whether Lena would still like to see the project when ready.", false);
    });

    // First test: AI attempts to hallucinate 'As promised, I will send...' even though hasExplicitCommitment is false -> rejected, keeps safe baseline!
    mockAi.mockResolvedValueOnce({
      ok: true,
      json: JSON.stringify({ draft: "Hi Lena, as promised I will send my project tomorrow." }),
    });

    render(<PersonPage />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Create draft" }));
    });
    const draftArea = screen.getByLabelText("Relationship draft") as HTMLTextAreaElement;
    expect(draftArea.value.toLowerCase()).not.toContain("as promised");
    expect(mockAi).toHaveBeenCalledTimes(1);
    const sentPayload = JSON.parse(mockAi.mock.calls[0]?.[0]?.data?.context ?? "{}");
    expect(sentPayload.recipient).toEqual({ name: "Lena", role: "Fintech PM" });
    expect(sentPayload.event).toEqual({ name: "Warsaw Product Night", topic: "Payments; AI" });
    expect(sentPayload.hasExplicitCommitment).toBe(false);

    // Second test: AI returns a valid, natural, promise-free draft -> upgrades cleanly!
    mockAi.mockResolvedValueOnce({
      ok: true,
      json: JSON.stringify({
        draft: "Hi Lena, great meeting you at Warsaw Product Night. I’d be glad to share the project we discussed once it’s ready.",
      }),
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Regenerate draft" }));
    });
    expect((screen.getByLabelText("Relationship draft") as HTMLTextAreaElement).value).toBe(
      "Hi Lena, great meeting you at Warsaw Product Night. I’d be glad to share the project we discussed once it’s ready.",
    );
  });
});
