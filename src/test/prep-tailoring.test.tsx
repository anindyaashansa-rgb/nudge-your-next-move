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
  it("keeps the changed aim, confirmed intro, expanded prep and save state after AI completes", () => {
    actions.exitDemo(); actions.reset();
    const base = fallbackPrep(null, "Meetup");
    params.id = actions.addEvent({ name: "Async event", type: "Meetup", prep: base });
    const token = actions.beginPrepTailoring(params.id, base);
    render(<PrepPage />);
    fireEvent.click(screen.getByRole("button", { name: "Edit", exact: true }));
    fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "I build climate tools." } });
    fireEvent.click(screen.getByRole("button", { name: "Save", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Change", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Find potential collaborators", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Go deeper", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Save prep", exact: true }));
    act(() => { actions.completePrepTailoring(params.id, token, { ...base, anchors: ["Generated intro"], goalTonight: "Generated aim" }); });
    const persisted = JSON.parse(localStorage.getItem("nudge.v1") ?? "{}").events[0];
    expect(persisted.prep.anchors[0]).toBe("I build climate tools.");
    expect(persisted.eventGoal).toBe("Find potential collaborators");
    expect(persisted.prep.goalTonight).toBe("Find one person working on something close to your interests and learn what they're building.");
    expect(screen.getByRole("button", { name: "Saved", exact: true })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Go deeper", exact: true })).toBeNull();
  });
  it("keeps an unconfirmed intro draft open when generated prep changes", () => {
    actions.exitDemo(); actions.reset();
    const base = fallbackPrep(null, "Meetup");
    params.id = actions.addEvent({ name: "Draft event", type: "Meetup", prep: base });
    const token = actions.beginPrepTailoring(params.id, base);
    render(<PrepPage />);
    fireEvent.click(screen.getByRole("button", { name: "Edit", exact: true }));
    fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "Still typing my own answer" } });
    act(() => { actions.completePrepTailoring(params.id, token, { ...base, anchors: ["Generated intro"] }); });
    expect(screen.getByLabelText("Your answer")).toHaveValue("Still typing my own answer");
  });
});