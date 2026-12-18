import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => ({}) }),
  Link: ({ children, to, params }: { children: ReactNode; to?: string; params?: { id?: string } }) => (
    <a href={params?.id ? `${to?.replace("$id", params.id)}` : to}>{children}</a>
  ),
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) =>
    select({ location: { pathname: "/conversations" } }),
}));

import { actions } from "@/lib/nudge/store";
import { localToday } from "@/lib/nudge/relationship-follow-up";
import type { NudgeState } from "@/lib/nudge/types";
import { Route as ConversationsRoute } from "@/routes/conversations";
import { Route as OnboardingRoute } from "@/routes/onboarding";

const PeoplePage = ConversationsRoute.options.component as ComponentType;
const OnboardingPage = OnboardingRoute.options.component as ComponentType;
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

describe("Stage 1 — People dashboard, direct capture, and explicit person linking", () => {
  it("records a new person directly from People without requiring an event, and preserves notes on failed storage", () => {
    render(<PeoplePage />);
    expect(screen.queryByLabelText("Needs attention")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Record a conversation/i }));
    fireEvent.change(screen.getByLabelText("Who did you meet?"), { target: { value: "Tomasz" } });
    fireEvent.change(screen.getByLabelText("New interaction note"), {
      target: { value: "Met over coffee in Warsaw. Talked about fintech payments." },
    });
    fireEvent.click(screen.getByRole("button", { name: "LinkedIn" }));

    const fail = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Quota");
    });
    fireEvent.click(screen.getByRole("button", { name: "Save conversation" }));
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
    expect((screen.getByLabelText("New interaction note") as HTMLTextAreaElement).value).toContain("fintech payments");

    fail.mockRestore();
    fireEvent.click(screen.getByRole("button", { name: "Save conversation" }));
    const people = read().people ?? [];
    expect(people).toHaveLength(1);
    expect(people[0]?.name).toBe("Tomasz");
    expect(read().interactions?.[0]).toMatchObject({
      name: "Tomasz",
      note: "Met over coffee in Warsaw. Talked about fintech payments.",
      connectionStatus: "LinkedIn",
      eventId: "",
    });
    expect(navigate).toHaveBeenCalledWith({ to: "/people/$id", params: { id: people[0]?.id } });
  });

  it("adds a second interaction to an existing person without duplicating them", () => {
    const firstId = actions.recordPersonConversation(
      { name: "Lena", note: "First chat at AI meetup.", connectionStatus: "LinkedIn" },
      false,
    );
    expect(firstId).toBeTruthy();
    render(<PeoplePage />);
    fireEvent.click(screen.getByRole("button", { name: /Record a conversation/i }));
    fireEvent.click(screen.getByRole("button", { name: "Someone I’ve met" }));
    fireEvent.change(screen.getByLabelText("New interaction note"), {
      target: { value: "Follow-up coffee chat two weeks later." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save conversation" }));

    expect(read().people).toHaveLength(1);
    expect(read().interactions).toHaveLength(2);
    expect(read().interactions?.every((c) => c.personId === firstId)).toBe(true);
  });

  it("keeps same-named people separate until explicitly merged, and leaves zero ghost shells after merging", () => {
    const eventA = actions.addEvent({ name: "Event A", type: "Meetup", confirmed: true });
    const eventB = actions.addEvent({ name: "Event B", type: "Meetup", confirmed: true });
    actions.captureConversation(eventA, { name: "Sam", note: "Sam from payments.", connectionStatus: null });
    actions.captureConversation(eventB, { name: "Sam", note: "Same Sam at second event.", connectionStatus: "LinkedIn" });

    const beforePeople = read().people ?? [];
    expect(beforePeople).toHaveLength(2);
    const [firstSam, secondSam] = beforePeople;
    if (!firstSam || !secondSam) throw new Error("Expected two separate people before explicit merge");

    expect(actions.mergePerson(secondSam.id, firstSam.id, false)).toBe(true);
    const afterPeople = read().people ?? [];
    expect(afterPeople).toHaveLength(1);
    expect(afterPeople[0]?.id).toBe(firstSam.id);
    const allCaptures = read().events.flatMap((e) => e.conversations ?? []);
    expect(allCaptures).toHaveLength(2);
    expect(allCaptures.every((c) => c.personId === firstSam.id)).toBe(true);
  });

  it("highlights due follow-ups and pending AI suggestions in Needs attention on People", () => {
    const personId = actions.recordPersonConversation(
      { name: "Marta", note: "We talked about product roles. I promised to share the Warsaw guide.", connectionStatus: null },
      false,
    );
    const capture = read().interactions?.[0];
    if (!capture) throw new Error("Missing capture");
    expect(
      actions.addMemory(
        personId,
        capture.id,
        capture.note,
        "Send Marta the Warsaw guide.",
        "commitment",
        "inference",
        false,
        "I promised to share the Warsaw guide.",
      ),
    ).toBe(true);
    const memoryId = read().people?.[0]?.memory.find((m) => m.category === "commitment")?.id;
    if (!memoryId) throw new Error("Missing memory item");
    actions.decideMemory(personId, memoryId, "approved", "Send Marta the Warsaw guide.", false);
    expect(actions.saveRelationshipFollowUp(personId, { dueDate: localToday(), status: "later", reasonId: memoryId }, false)).toBe(true);

    render(<PeoplePage />);
    const attention = screen.getByLabelText("Needs attention");
    expect(attention.textContent).toContain("Marta");
    expect(attention.textContent).toContain("Follow-up due");
  });

  it("lets a post-event user jump straight from 30-second setup to People via Record someone I already met", () => {
    render(<OnboardingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    fireEvent.click(screen.getByRole("radio", { name: /Product/ }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("radio", { name: /Meet peers in my field/ }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    fireEvent.change(screen.getByLabelText("Where are you building your network?"), { target: { value: "Warsaw" } });
    fireEvent.click(screen.getByRole("option", { name: /Warsaw, Poland/ }));
    fireEvent.click(screen.getByRole("button", { name: "Record someone I already met" }));

    expect(read().profile?.location).toBe("Warsaw, Poland");
    expect(navigate).toHaveBeenCalledWith({ to: "/conversations", search: {} });
  });

  it("supports inline event naming, optional role/company capture, clean empty/form states, and By event person links", () => {
    render(<PeoplePage />);
    // Empty state hides filter pills and search box
    expect(screen.queryByRole("button", { name: "All people" })).toBeNull();
    expect(screen.queryByLabelText("Find a person")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Record a conversation/i }));
    fireEvent.change(screen.getByLabelText("Who did you meet?"), { target: { value: "Kasia" } });
    fireEvent.change(screen.getByLabelText("Role (optional)"), { target: { value: "Payments PM" } });
    fireEvent.change(screen.getByLabelText("Company (optional)"), { target: { value: "Adyen" } });
    fireEvent.change(screen.getByLabelText("New interaction note"), {
      target: { value: "Discussed instant payments in Europe." },
    });
    fireEvent.change(screen.getByLabelText("Interaction event"), { target: { value: "__new__" } });
    fireEvent.change(screen.getByLabelText("New event name"), { target: { value: "Warsaw FinTech Night" } });
    fireEvent.click(screen.getByRole("button", { name: "Email / Message" }));
    fireEvent.click(screen.getByRole("button", { name: "Save conversation" }));

    const state = read();
    expect(state.events).toHaveLength(1);
    expect(state.events[0]?.name).toBe("Warsaw FinTech Night");
    expect(state.people?.[0]).toMatchObject({ name: "Kasia", role: "Payments PM", company: "Adyen" });

    // Re-render People list: Role · Company appears on row, and By event links straight to /people/$id
    cleanup();
    render(<PeoplePage />);
    expect(screen.getByText("Payments PM · Adyen")).toBeTruthy();
    // Search stays hidden with only 1 person
    expect(screen.queryByLabelText("Find a person")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "By event" }));
    const link = screen.getByText("Kasia").closest("a");
    expect(link?.getAttribute("href")).toBe(`/people/${state.people?.[0]?.id}`);
  });
});
