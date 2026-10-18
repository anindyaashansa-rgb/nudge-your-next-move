import { fireEvent, render, screen, cleanup, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const demoMode = vi.hoisted(() => ({ mode: "explore" as "guided" | "explore" }));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useParams: () => ({ id: "room-test" }) }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
  useNavigate: () => vi.fn(),
  useRouterState: ({ select }: { select: (state: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/room/room-test" } }),
}));
vi.mock("@/lib/nudge/store", () => ({
  useNudge: () => ({
    hydrated: true, isDemo: true, profile: null, demoJourney: { mode: demoMode.mode },
    events: [{ id: "room-test", name: "Product & AI Community Night", confirmed: true, language: "English" }],
  }),
  actions: { exitDemo: vi.fn(), setActive: vi.fn() },
}));
vi.mock("@/lib/nudge/ai.functions", () => ({ aiGenerate: vi.fn() }));

import { Route } from "@/routes/room.$id";
import { aiGenerate } from "@/lib/nudge/ai.functions";

const Room = Route.options.component as ComponentType;
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
afterEach(() => { cleanup(); demoMode.mode = "explore"; vi.clearAllMocks(); });

describe("fixed demo coaching", () => {
  it.each(["guided", "explore"] as const)("never calls live AI for group coaching or adaptation in %s mode", (mode) => {
    demoMode.mode = mode;
    render(<Room />);
    tap("Everyone’s already in groups");
    tap("Make it smaller");
    tap("Try another way");
    tap("I tried it");
    tap("It worked");
    tap("I don’t know what to say next");
    expect(aiGenerate).not.toHaveBeenCalled();
  });
});

describe("fresh in-room situation selection", () => {
  it("asks one clarification for ambiguous input and uses the answer for a concrete move", () => {
    render(<Room />);
    tap("Something else");
    fireEvent.change(screen.getByLabelText("Tell Nudge what’s happening…"), { target: { value: "I’m not sure about this" } });
    tap("Show me one next step");
    expect(screen.queryByRole("button", { name: "I tried it" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Tell Nudge what’s happening…"), { target: { value: "They’re already talking to three other people" } });
    tap("Show me one next step");
    expect(screen.getByRole("button", { name: "I tried it" })).toBeTruthy();
    expect(screen.getByText("I’m not sure about this")).toBeTruthy();
  });
  it.each(["Change situation", "The situation changed", "I need another nudge", "Take a break"])(
    "clears old custom context and opens a new custom field in one tap after %s",
    async (destination) => {
      render(<Room />);
      tap("Something else");
      fireEvent.change(screen.getByLabelText("Tell Nudge what’s happening…"), {
        target: { value: "People are speaking another language" },
      });
      tap("Show me one next step");
      if (destination === "The situation changed" || destination === "I need another nudge") {
        tap("I tried it"); tap(destination);
      } else if (destination === "Take a break") {
        tap(destination); tap("Give me another nudge");
      } else tap(destination);

      expect(screen.queryByRole("button", { name: "People around me are speaking another language" })).toBeNull();
      expect(screen.queryByLabelText("Tell Nudge what’s happening…")).toBeNull();
      tap("Something else");
      await waitFor(() => expect((screen.getByLabelText("Tell Nudge what’s happening…") as HTMLTextAreaElement).value).toBe(""));
      expect((screen.getByRole("button", { name: "Show me one next step" }) as HTMLButtonElement).disabled).toBe(true);
    },
  );
});