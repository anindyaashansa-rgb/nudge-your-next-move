import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({ children, to }: { children: ReactNode; to?: string }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) =>
    select({ location: { pathname: "/follow-ups" } }),
}));

import { actions } from "@/lib/nudge/store";
import { localOffsetDate, localToday } from "@/lib/nudge/relationship-follow-up";
import type { NudgeState } from "@/lib/nudge/types";
import { Route as FollowUpsRoute } from "@/routes/follow-ups";

const FollowUpsPage = FollowUpsRoute.options.component as ComponentType;
const read = (): NudgeState => JSON.parse(localStorage.getItem("nudge.v1") ?? "{}");

beforeEach(() => {
  actions.exitDemo();
  actions.reset();
  navigate.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  actions.exitDemo();
  actions.reset();
});

describe("Follow-ups page — grounded badges, open commitments, LinkedIn bridge, quick actions, and caught-up state", () => {
  it("never badges a planned follow-up as 'Reason approved' or 'Reason confirmed' when zero reasons are confirmed", () => {
    const eventId = actions.addEvent({ name: "Warsaw Product Night", type: "Meetup", confirmed: true });
    const personId = actions.recordPersonConversation(
      {
        name: "Marek Nowak",
        note: "Quick hello near the coffee bar.",
        connectionStatus: "Not yet",
      },
      false,
      eventId,
      { role: "PM", company: "Allegro", followUpIntent: "later" },
    );
    expect(personId).toBeTruthy();

    render(<FollowUpsPage />);
    expect(screen.getByText("Planned · Confirm a reason")).toBeTruthy();
    expect(screen.queryByText(/Reason approved/i)).toBeNull();
    expect(screen.queryByText(/Reason confirmed/i)).toBeNull();

    // Rich context + LinkedIn bridge shown right on the card
    expect(screen.getByText("PM · Allegro · Warsaw Product Night")).toBeTruthy();
    const linkedIn = screen.getByRole("link", { name: /Not connected yet · Find on LinkedIn/i });
    expect(linkedIn.getAttribute("href")).toContain("Marek%20Nowak%20Allegro%20PM");
  });

  it("supports Snooze +3d, Copy draft (without marking sent), Mark sent, Open commitments persistence, and You’re all caught up", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });

    const eventId = actions.addEvent({ name: "Warsaw FinTech Meetup", type: "Meetup", confirmed: true });
    const personId = actions.recordPersonConversation(
      {
        name: "Elena Rossi",
        note: "Discussed open banking APIs. I promised to share my onboarding checklist.",
        connectionStatus: "LinkedIn",
      },
      false,
      eventId,
      { role: "Founder", company: "PayFlow" },
    );

    const capture = read().events[0]?.conversations?.[0];
    if (!capture) throw new Error("Missing capture");

    act(() => {
      actions.addMemory(
        personId,
        capture.id,
        capture.note,
        "Share your onboarding checklist with Elena.",
        "commitment",
        "inference",
        false,
        "I promised to share my onboarding checklist.",
      );
      const memId = read().people?.[0]?.memory.find((m) => m.category === "commitment")?.id;
      if (!memId) throw new Error("Missing commitment");
      actions.decideMemory(personId, memId, "approved", "Share your onboarding checklist with Elena.", false);
      actions.saveRelationshipFollowUp(
        personId,
        {
          reasonId: memId,
          draft: "Hi Elena, great meeting you! Here is the onboarding checklist I mentioned.",
          dueDate: localToday(),
          status: "draft_ready",
        },
        false,
      );
    });

    render(<FollowUpsPage />);

    // Appears in Due now AND Open commitments
    expect(screen.getByLabelText("Due now")).toBeTruthy();
    expect(screen.getByLabelText("Open commitments")).toBeTruthy();

    // 1. Copy draft NEVER marks message as sent
    fireEvent.click(screen.getByRole("button", { name: "Copy draft" }));
    await screen.findByRole("button", { name: "Copied draft" });
    expect(read().people?.[0]?.followUp?.status).toBe("draft_ready");
    expect(read().people?.[0]?.followUp?.outcomes).toHaveLength(0);

    // 2. Snooze +3d moves dueDate forward by 3 days (out of Due now into Ready to reach out)
    fireEvent.click(screen.getByRole("button", { name: "Snooze +3d" }));
    expect(read().people?.[0]?.followUp?.dueDate).toBe(localOffsetDate(3));
    expect(screen.queryByLabelText("Due now")).toBeNull();
    expect(screen.getByLabelText("Ready to follow up")).toBeTruthy();

    // 3. Mark sent moves follow-up message to sent, BUT Open commitments stays visible until commitment is marked done!
    fireEvent.click(screen.getByRole("button", { name: "Mark sent" }));
    expect(read().people?.[0]?.followUp?.status).toBe("sent");
    expect(screen.getByLabelText("Open commitments")).toBeTruthy();
    expect(screen.getByText("Message sent · Commitment open")).toBeTruthy();
    expect(screen.queryByText("You’re all caught up")).toBeNull();

    // 4. Mark commitment done resolves the open commitment -> shows calm "You’re all caught up" state
    fireEvent.click(screen.getByRole("button", { name: "Mark commitment done" }));
    expect(read().people?.[0]?.followUp?.outcomes.map((o) => o.kind)).toEqual(["sent", "commitment_completed"]);
    expect(screen.queryByLabelText("Open commitments")).toBeNull();
    expect(screen.getByText("You’re all caught up")).toBeTruthy();
  });
});
