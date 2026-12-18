import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const params = vi.hoisted(() => ({ id: "" }));
const navigate = vi.hoisted(() => vi.fn());
const mockAi = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useParams: () => params }),
  Link: ({ children, to }: { children: ReactNode; to?: string }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) =>
    select({ location: { pathname: `/people/${params.id}` } }),
}));

vi.mock("@/lib/nudge/ai.functions", () => ({ aiGenerate: mockAi }));

import { actions } from "@/lib/nudge/store";
import { localMemoryProposals, validateMemoryProposal } from "@/lib/nudge/relationship-memory";
import { reconnectReasons } from "@/lib/nudge/relationship-follow-up";
import type { NudgeState } from "@/lib/nudge/types";
import { Route as PersonRoute } from "@/routes/people.$id";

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

describe("Stage 2 — Hybrid AI Memory safeguards", () => {
  it("keeps unknown Role and Company as Not recorded until the user explicitly records them", () => {
    params.id = actions.recordPersonConversation(
      { name: "Anna", note: "Met at Warsaw FinTech meetup. Talked about PSD3 payments.", connectionStatus: "LinkedIn" },
      false,
    );
    render(<PersonPage />);
    const details = screen.getByLabelText("Recorded details");
    expect(details.textContent).toContain("Not recorded");
    expect(read().people?.[0]?.role).toBeUndefined();
    expect(read().people?.[0]?.company).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: /Edit details/i }));
    fireEvent.change(screen.getByLabelText("Recorded role"), { target: { value: "Product Lead" } });
    fireEvent.click(screen.getByRole("button", { name: "Save details" }));

    expect(read().people?.[0]?.role).toBe("Product Lead");
    expect(read().people?.[0]?.company).toBeNull();
    expect(screen.getByLabelText("Recorded details").textContent).toContain("Product Lead");
    expect(screen.getByLabelText("Recorded details").textContent).toContain("Not recorded");
  });

  it("keeps AI inferences pending until approved, supports editing, and prevents rejected items from reappearing or feeding follow-ups", async () => {
    const note = "We talked about cross-border payments. I promised to send my PSD3 summary next week.";
    params.id = actions.recordPersonConversation({ name: "Anna", note, connectionStatus: "LinkedIn" }, false);
    mockAi.mockResolvedValue({
      ok: true,
      json: JSON.stringify({
        items: [
          {
            text: "You both discussed cross-border payments.",
            quote: "We talked about cross-border payments.",
            category: "interest",
          },
          {
            text: "Send Anna your PSD3 summary next week.",
            quote: "I promised to send my PSD3 summary next week.",
            category: "commitment",
          },
        ],
      }),
    });

    render(<PersonPage />);
    fireEvent.click(screen.getByRole("button", { name: /Organise note/i }));
    await screen.findByLabelText("Suggestions to review");

    // Suggestions start pending — zero approved follow-up reasons yet
    const personBefore = read().people?.[0];
    if (!personBefore) throw new Error("Missing person");
    expect(reconnectReasons(read(), personBefore)).toHaveLength(0);

    // Reject the commitment suggestion
    fireEvent.click(screen.getAllByRole("button", { name: /^Reject$/i })[1]!);

    // Approve the shared interest after editing
    fireEvent.click(screen.getByRole("button", { name: /^Edit$/i }));
    fireEvent.change(screen.getByLabelText("Edit memory"), {
      target: { value: "Shared interest in European cross-border payments." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save & confirm/i }));

    const afterDecisions = read().people?.[0];
    if (!afterDecisions) throw new Error("Missing person");
    expect(afterDecisions.memory.some((m) => m.decision === "rejected" && m.category === "commitment")).toBe(true);
    expect(
      afterDecisions.memory.some(
        (m) => m.decision === "approved" && m.text === "Shared interest in European cross-border payments.",
      ),
    ).toBe(true);
    // Rejected commitment must NEVER feed reconnectReasons
    expect(reconnectReasons(read(), afterDecisions)).toHaveLength(0);

    // Clicking Organise note again must NOT re-add the rejected commitment or duplicate the approved item
    fireEvent.click(screen.getByRole("button", { name: /Organise note/i }));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("already been reviewed or dismissed"),
    );
    expect(read().people?.[0]?.memory.filter((m) => m.origin !== "explicit")).toHaveLength(2);
  });

  it("never invents details for brief notes ('Met Sam. Nice chat.') and never turns interest into a commitment", () => {
    params.id = actions.recordPersonConversation({ name: "Sam", note: "Met Sam. Nice chat.", connectionStatus: null }, false);
    const briefCapture = read().interactions?.[0];
    if (!briefCapture) throw new Error("Missing capture");
    expect(localMemoryProposals(briefCapture).items).toEqual([]);

    // Unquoted / fabricated AI claims are rejected by validateMemoryProposal
    expect(() =>
      validateMemoryProposal(
        { items: [{ text: "Works as VP at Stripe", quote: "VP at Stripe", category: "interest" }] },
        briefCapture,
      ),
    ).toThrow();

    // Interest without a first-person promise never produces a local commitment
    const interestNote = "We talked about fintech. She’d like to see my project when it’s ready. No promise made.";
    const lenaId = actions.recordPersonConversation({ name: "Lena", note: interestNote, connectionStatus: null }, false);
    const lenaCapture = read().interactions?.find((c) => c.personId === lenaId);
    if (!lenaCapture) throw new Error("Missing Lena capture");
    const proposals = localMemoryProposals(lenaCapture).items;
    expect(proposals.some((p) => p.category === "commitment")).toBe(false);
    expect(proposals.some((p) => p.category === "reason")).toBe(true);
  });

  it("preserves original note history on edits (including event notes) and marks older memory stale", () => {
    const eventId = actions.addEvent({ name: "Warsaw Product Meetup", type: "Meetup", confirmed: true });
    params.id = actions.recordPersonConversation(
      { name: "Marek", note: "I promised to send the API docs tomorrow.", connectionStatus: "LinkedIn" },
      false,
      eventId,
    );
    const capture = read().events[0]?.conversations?.[0];
    if (!capture) throw new Error("Missing event capture");
    actions.addMemory(
      params.id,
      capture.id,
      capture.note,
      "Send Marek the API docs.",
      "commitment",
      "inference",
      false,
      "I promised to send the API docs tomorrow.",
    );
    const itemId = read().people?.[0]?.memory.find((m) => m.category === "commitment")?.id;
    if (!itemId) throw new Error("Missing memory item");
    actions.decideMemory(params.id, itemId, "approved", "Send Marek the API docs.", false);

    render(<PersonPage />);
    fireEvent.click(screen.getByRole("button", { name: "Edit note" }));
    fireEvent.change(screen.getByLabelText("Edit interaction note"), {
      target: { value: "Actually Marek will send me his API docs first." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));

    const updatedCapture = read().events[0]?.conversations?.[0];
    expect(updatedCapture?.originalNote).toBe("I promised to send the API docs tomorrow.");
    expect(updatedCapture?.note).toBe("Actually Marek will send me his API docs first.");
    expect(updatedCapture?.revisions).toHaveLength(1);

    const updatedPerson = read().people?.[0];
    if (!updatedPerson) throw new Error("Missing person");
    const oldItem = updatedPerson.memory.find((m) => m.id === itemId);
    expect(oldItem?.stale).toBe(true);
    expect(reconnectReasons(read(), updatedPerson)).toHaveLength(0);
  });
});
