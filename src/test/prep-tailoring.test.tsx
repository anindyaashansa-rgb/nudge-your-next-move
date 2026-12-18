import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const params = vi.hoisted(() => ({ id: "" }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useParams: () => params }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
  useNavigate: () => vi.fn(),
  useRouterState: ({ select }: { select: (state: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/prep/event" } }),
}));
import { Route } from "@/routes/prep.$id";
import { actions } from "@/lib/nudge/store";
import { fallbackPrep } from "@/lib/nudge/content";

const PrepPage = Route.options.component as ComponentType;
afterEach(() => { cleanup(); actions.exitDemo(); actions.reset(); });

describe("prep interaction state during tailoring", () => {
  it("keeps the changed aim, confirmed intro, expanded prep (with Show less) and automatic save state after AI completes", () => {
    actions.exitDemo(); actions.reset();
    const base = fallbackPrep(null, "Meetup");
    params.id = actions.addEvent({ name: "Async event", type: "Meetup", prep: base });
    const token = actions.beginPrepTailoring(params.id, base);
    render(<PrepPage />);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "I build climate tools." } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    fireEvent.click(screen.getByRole("button", { name: "Find potential collaborators" }));
    fireEvent.click(screen.getByRole("button", { name: "Go deeper" }));
    act(() => { actions.completePrepTailoring(params.id, token, { ...base, anchors: ["Generated intro"], goalTonight: "Generated aim" }); });
    const persisted = JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events[0];
    expect(persisted.prep.anchors[0]).toBe("I build climate tools.");
    expect(persisted.eventGoal).toBe("Find potential collaborators");
    expect(persisted.prep.goalTonight).toBe("Find one person working on something close to your interests and learn what they're building.");
    expect(screen.getByText(/Prep saved automatically on this device/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /At the event\? Open Coach/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Go deeper" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Show less/i }));
    expect(screen.getByRole("button", { name: "Go deeper" })).toBeTruthy();
  });

  it("grounds fallbackPrep in user specialty, city, Q4 challenge, and literal agenda speakers/topic tables", () => {
    const richPrep = fallbackPrep(
      {
        stage: "Working professional",
        industry: "Product",
        specialty: "Payments & FinTech",
        goal: "Meet peers in my field",
        challenges: ["Joining an existing group"],
        location: "Warsaw, Poland",
        placeTenure: "Just getting started",
        feeling: "",
        intro: "",
      },
      "Meetup",
      {
        name: "Warsaw FinTech & AI Product Night",
        topic: "Cross-border payments; AI in FinTech; Product leadership",
        networkingText: "19:45–21:00",
        eventGoal: "Meet people in my field",
        sourceText: `Agenda:
- 18:00–18:20 Registration and welcome coffee in the café lounge
- 18:20–18:55 Building High-Trust Payment Products Across Borders — Karolina Wiśniewska, VP of Product, PayBridge (lessons from reducing checkout drop-off)
- 18:55–19:30 Practical AI Guardrails in Financial Services — Lukas Novak, Staff AI PM, NordCard (how his team evaluates reliability)
- 19:45–21:00 Open networking & optional topic tables`,
      },
    );

    expect(richPrep.anchors[0]).toContain("Payments & FinTech");
    expect(richPrep.anchors[0]).toContain("Warsaw");
    expect(richPrep.knowBefore?.[0]).toContain("Karolina Wiśniewska");
    expect(richPrep.knowBefore?.[0]).not.toContain(";");
    expect(richPrep.secondIsSpeaker).toBe(true);
    expect(richPrep.keepGoing[1]).toContain("Karolina");
    expect(richPrep.firstMove).toContain("topic tables");
  });
  it("keeps an unconfirmed intro draft open when generated prep changes", () => {
    actions.exitDemo(); actions.reset();
    const base = fallbackPrep(null, "Meetup");
    params.id = actions.addEvent({ name: "Draft event", type: "Meetup", prep: base });
    const token = actions.beginPrepTailoring(params.id, base);
    render(<PrepPage />);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "Still typing my own answer" } });
    act(() => { actions.completePrepTailoring(params.id, token, { ...base, anchors: ["Generated intro"] }); });
    expect(screen.getByLabelText("Your answer")).toHaveValue("Still typing my own answer");
  });
});