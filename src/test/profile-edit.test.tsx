import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => ({ edit: true }) }),
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/profile" } }),
}));
import { actions } from "@/lib/nudge/store";
import { DEMO_PROFILE } from "@/lib/nudge/demo";
import { Route } from "@/routes/onboarding";
import { Route as ProfileRoute } from "@/routes/profile";
const Onboarding = Route.options.component as ComponentType;
const ProfilePage = ProfileRoute.options.component as ComponentType;
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const read = () => JSON.parse(localStorage.getItem("nudge.v1") ?? "{}");
beforeEach(() => { actions.exitDemo(); actions.reset(); navigate.mockClear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("current profile editing", () => {
  it("updates one answer while retaining current context and event identity", () => {
    actions.setProfile(DEMO_PROFILE);
    const id = actions.addEvent({ name: "Saved event", type: "Meetup" });
    render(<Onboarding />);
    expect(screen.getByRole("radio", { name: /In transition/ }).getAttribute("aria-checked")).toBe("true");
    tap("Continue");
    expect((screen.getByLabelText("Industry or specialty") as HTMLInputElement).value).toBe("Fintech");
    fireEvent.change(screen.getByLabelText("Industry or specialty"), { target: { value: "Healthcare" } });
    for (let i = 0; i < 3; i++) tap("Continue");
    expect((screen.getByLabelText("Where are you building your network?") as HTMLInputElement).value).toBe("Warsaw, Poland");
    tap("Save profile");
    expect(read().profile).toEqual({ ...DEMO_PROFILE, specialty: "Healthcare" });
    expect(read().events).toHaveLength(1);
    expect(read().events[0].id).toBe(id);
    expect(navigate).toHaveBeenCalledWith({ to: "/profile" });
  });
  it("round-trips resolved custom answers without replacing them with option labels", () => {
    const profile = { ...DEMO_PROFILE, stage: "Returning researcher", industry: "Architecture", goal: "Find research partners", challenges: ["Starting a conversation", "Discussing research"] };
    actions.setProfile(profile);
    render(<Onboarding />);
    expect((screen.getByLabelText("Tell us briefly") as HTMLInputElement).value).toBe("Returning researcher");
    tap("Continue");
    expect((screen.getByLabelText("Tell us briefly") as HTMLInputElement).value).toBe("Architecture");
    tap("Continue");
    expect((screen.getByLabelText("Tell us briefly") as HTMLInputElement).value).toBe("Find research partners");
    tap("Continue");
    expect((screen.getByLabelText("Tell us briefly") as HTMLInputElement).value).toBe("Discussing research");
    tap("Continue"); tap("Save profile");
    expect(read().profile).toEqual(profile);
  });
  it("preserves skipped optional context without requiring new answers", () => {
    actions.setProfile({ ...DEMO_PROFILE, stage: null, challenges: null, placeTenure: null });
    render(<Onboarding />);
    for (let i = 0; i < 4; i++) tap("Continue");
    tap("Save profile");
    expect(read().profile).toMatchObject({ stage: null, challenges: null, placeTenure: null });
  });
  it("does not reset without confirmation and clears profile, events and notes after confirmation", () => {
    actions.setProfile(DEMO_PROFILE);
    const id = actions.addEvent({ name: "Saved event", type: "Meetup" });
    actions.captureConversation(id, { name: "Lena", note: "Saved note", connectionStatus: null });
    const original = localStorage.getItem("nudge.v1");
    render(<ProfilePage />);
    tap("Reset Nudge data");
    expect(localStorage.getItem("nudge.v1")).toBe(original);
    tap("Cancel");
    expect(localStorage.getItem("nudge.v1")).toBe(original);
    tap("Reset Nudge data");
    tap("Reset data");
    expect(read()).toEqual({ profile: null, events: [], activeEventId: null });
  });
  it("does not leave Profile or claim a reset when browser storage refuses the write", () => {
    actions.setProfile(DEMO_PROFILE);
    const original = localStorage.getItem("nudge.v1");
    render(<ProfilePage />);
    tap("Reset Nudge data");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
    tap("Reset data");
    expect(localStorage.getItem("nudge.v1")).toBe(original);
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});