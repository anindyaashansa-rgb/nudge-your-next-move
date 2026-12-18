import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());
const searchParams = vi.hoisted(() => ({ current: {} as { event?: string; record?: string } }));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => searchParams.current }),
  Link: ({ children, to }: { children: ReactNode; to?: string }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) =>
    select({ location: { pathname: "/conversations" } }),
}));

import { EventsList } from "@/components/nudge/events-list";
import { ConversationCaptureScreen } from "@/components/nudge/conversation-capture";
import { localExtractEventFacts } from "@/lib/nudge/event-input";
import { localOffsetDate } from "@/lib/nudge/relationship-follow-up";
import { actions } from "@/lib/nudge/store";
import type { NudgeState } from "@/lib/nudge/types";
import { Route as ConversationsRoute } from "@/routes/conversations";

const PeoplePage = ConversationsRoute.options.component as ComponentType;
const read = (): NudgeState => JSON.parse(localStorage.getItem("nudge.v1") ?? "{}");

beforeEach(() => {
  actions.exitDemo();
  actions.reset();
  navigate.mockClear();
  searchParams.current = {};
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  actions.exitDemo();
  actions.reset();
});

describe("Cross-tab coherence across Events, People, and Follow-ups", () => {
  it("shows '+ Add person' on 0-person Event cards and 'People (1)' + 'Open Follow-ups →' once someone with a follow-up is saved", () => {
    const eventId = actions.addEvent({ name: "Warsaw AI Meetup", type: "Meetup", confirmed: true });
    let state = read();

    render(<EventsList events={state.events} people={state.people} isDemo={false} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Add person" }));
    expect(navigate).toHaveBeenCalledWith({
      to: "/conversations",
      search: { event: eventId, record: "1" },
    });

    cleanup();
    actions.recordPersonConversation(
      { name: "Tomek", note: "Discussed fintech APIs.", connectionStatus: "LinkedIn" },
      false,
      eventId,
      { followUpIntent: "yes" },
    );
    state = read();

    render(<EventsList events={state.events} people={state.people} isDemo={false} />);
    expect(screen.getByRole("button", { name: "People (1)" })).toBeTruthy();
    const followUpLink = screen.getByRole("link", { name: /1 follow-up planned · Open Follow-ups/i });
    expect(followUpLink.getAttribute("href")).toBe("/follow-ups");
  });

  it("unifies in-event Coach capture with Email / Message, optional Role/Company & follow-up intent, and links to People & Follow-ups", () => {
    const eventId = actions.addEvent({ name: "Warsaw Product Night", type: "Meetup", confirmed: true });

    render(<ConversationCaptureScreen eventId={eventId} onBack={vi.fn()} />);

    // Uses Email / Message instead of raw 'Other'
    expect(screen.getByRole("button", { name: "Email / Message" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Other" })).toBeNull();

    fireEvent.change(screen.getByLabelText("Who did you meet?"), { target: { value: "Zofia" } });
    fireEvent.click(screen.getByRole("button", { name: /\+ Add role or company/i }));
    fireEvent.change(screen.getByLabelText("Role (optional)"), { target: { value: "Design Lead" } });
    fireEvent.change(screen.getByLabelText("Company (optional)"), { target: { value: "Wise" } });
    fireEvent.change(screen.getByLabelText("What do you want to remember?"), {
      target: { value: "Great talk about multi-currency UX." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Email / Message" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    fireEvent.click(screen.getByRole("button", { name: "Save and get back to the event" }));

    const savedPerson = read().people?.[0];
    expect(savedPerson).toMatchObject({
      name: "Zofia",
      role: "Design Lead",
      company: "Wise",
      followUp: expect.objectContaining({ status: "later", dueDate: localOffsetDate(2) }),
    });

    expect(screen.getByRole("link", { name: /Open in People/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Go to Follow-ups/i })).toBeTruthy();
  });

  it("pre-selects the event and opens capture automatically when navigating from '+ Add person' on an Event card", () => {
    const eventId = actions.addEvent({ name: "Founders Breakfast", type: "Meetup", confirmed: true });
    searchParams.current = { event: eventId, record: "1" };

    render(<PeoplePage />);
    const eventSelect = screen.getByLabelText("Interaction event") as HTMLSelectElement;
    expect(eventSelect.value).toBe(eventId);
    expect(screen.getByRole("link", { name: "Prep" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Coach" })).toBeTruthy();
  });

  it("extracts literal pasted event lines locally without inventing missing fields", () => {
    const facts = localExtractEventFacts(
      "Warsaw FinTech & Payments Night\nWhen: 2026-12-20 18:30\nWhere: Campus Warsaw\nLanguage: English\nhttps://example.com/invite",
    );
    expect(facts.name).toBe("Warsaw FinTech & Payments Night");
    expect(facts.dateText).toBe("2026-12-20 18:30");
    expect(facts.startDateTime).toBe("2026-12-20T18:30");
    expect(facts.venue).toBe("Campus Warsaw");
    expect(facts.language).toBe("English");
    expect(facts.networkingText).toBe("");
  });
});
