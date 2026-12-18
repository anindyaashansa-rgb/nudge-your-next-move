import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());
const routeParams = vi.hoisted(() => ({ id: "shebuilds-sample" }));
const currentPath = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    options,
    useSearch: () => ({}),
    useParams: () => routeParams,
  }),
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) =>
    select({ location: { pathname: currentPath.pathname } }),
}));

import { actions } from "@/lib/nudge/store";
import { DEMO_EVENT_ID, DEMO_STORY } from "@/lib/nudge/demo";
import { ConversationCaptureScreen } from "@/components/nudge/conversation-capture";
import { DemoEnd, DemoEntry } from "@/components/nudge/demo-story";
import { Route as IndexRoute } from "@/routes/index";
import { Route as OnboardingRoute } from "@/routes/onboarding";
import { Route as PrepRoute } from "@/routes/prep.$id";
import { Route as RoomRoute } from "@/routes/room.$id";
import { Route as PersonRoute } from "@/routes/people.$id";
import { Route as FollowUpsRoute } from "@/routes/follow-ups";

const IndexPage = IndexRoute.options.component as ComponentType;
const Onboarding = OnboardingRoute.options.component as ComponentType;
const PrepPage = PrepRoute.options.component as ComponentType;
const RoomPage = RoomRoute.options.component as ComponentType;
const PersonPage = PersonRoute.options.component as ComponentType;
const FollowUpsPage = FollowUpsRoute.options.component as ComponentType;

const read = () => JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}");

beforeEach(() => {
  actions.exitDemo();
  actions.startDemo();
  routeParams.id = DEMO_EVENT_ID;
  currentPath.pathname = "/";
  navigate.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  actions.exitDemo();
});

describe("unified real-app interactive demo", () => {
  it("offers both full setup walkthrough and a 1-tap skip-setup shortcut on /demo without top demo banner noise", () => {
    currentPath.pathname = "/demo";
    render(<DemoEntry />);
    expect(screen.getByText(/Walk through Nudge with Maya/i)).toBeTruthy();
    expect(screen.getByText("Event Prep")).toBeTruthy();
    expect(screen.getByText("Event Coach")).toBeTruthy();
    expect(screen.queryByText(/Demo · Step/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Skip setup/i }));
    expect(navigate).toHaveBeenCalledWith({ to: "/" });
  });

  it("completes Maya’s onboarding and lands directly on the real Events tab (Option A) without touching real user data", () => {
    const original = localStorage.getItem("nudge.v1");
    currentPath.pathname = "/onboarding";
    render(<Onboarding />);
    expect(screen.getByLabelText("Demo guide: Setup")).toBeTruthy();
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Continue to Maya’s event" }));
    expect(read().profile).toMatchObject({
      stage: "In transition",
      industry: "Product",
      specialty: "Fintech",
      goal: "Explore career opportunities",
      challenges: ["Joining an existing group", "Following up and staying in touch"],
      location: "Warsaw, Poland",
      placeTenure: "Just getting started",
    });
    expect(navigate).toHaveBeenCalledWith({ to: "/" });
    expect(localStorage.getItem("nudge.v1")).toBe(original);
  });

  it("requires explicit onboarding continuation and stores changed answers only in demo", () => {
    const original = localStorage.getItem("nudge.v1");
    currentPath.pathname = "/onboarding";
    render(<Onboarding />);
    fireEvent.click(screen.getByRole("radio", { name: /Working professional/ }));
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.change(screen.getByLabelText("Industry or specialty"), { target: { value: "Healthcare" } });
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to Maya’s event" }));
    expect(read().profile).toMatchObject({
      stage: "Working professional",
      industry: "Product",
      specialty: "Healthcare",
      location: "Warsaw, Poland",
    });
    expect(navigate).toHaveBeenCalledWith({ to: "/" });
    expect(localStorage.getItem("nudge.v1")).toBe(original);
  });

  it("runs Events → Prep → Coach → real Person page with untouched real app screens and single top Narrator Bar", () => {
    const original = localStorage.getItem("nudge.v1");

    // Step 1a: Real Events screen (Index) with single top Narrator Bar + expandable 'How this works'
    currentPath.pathname = "/";
    render(<IndexPage />);
    expect(screen.getByLabelText("Demo guide: Step 1 of 4 · Events")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /How this works/i }));
    expect(screen.getByText(/Each event card covers all 3 stages/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Prep" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/prep/$id", params: { id: DEMO_EVENT_ID } });
    cleanup();
    navigate.mockClear();

    // Step 1b: Real Prep screen with real Prep · Before | Coach · At event header and direct Coach CTA
    currentPath.pathname = `/prep/${DEMO_EVENT_ID}`;
    render(<PrepPage />);
    expect(screen.getByLabelText("Demo guide: Step 1 of 4 · Prep")).toBeTruthy();
    expect(screen.getByText("Prep · Before")).toBeTruthy();
    expect(screen.getByText("Coach · At event")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "At the event? Open Coach" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/room/$id", params: { id: DEMO_EVENT_ID } });
    cleanup();
    navigate.mockClear();

    // Step 2: Real Coach screen with real top Record a conversation button & pre-filled Lena capture
    currentPath.pathname = `/room/${DEMO_EVENT_ID}`;
    render(<RoomPage />);
    expect(screen.getByLabelText("Demo guide: Step 2 of 4 · Coach")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Record a conversation" }));
    expect(screen.getByLabelText("Demo guide: Step 2 of 4 · Record chat")).toBeTruthy();
    expect((screen.getByLabelText("Who did you meet?") as HTMLInputElement).value).toBe("Lena");
    expect((screen.getByLabelText("Role (optional)") as HTMLInputElement).value).toBe("Fintech product");
    expect((screen.getByLabelText("Company (optional)") as HTMLInputElement).value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Save and review in People" }));

    const lenaId = read().people?.[0]?.id as string;
    expect(lenaId).toBeTruthy();
    expect(navigate).toHaveBeenCalledWith({ to: "/people/$id", params: { id: lenaId } });
    cleanup();
    navigate.mockClear();

    // Step 3: Real Person page (/people/$id) showcasing Hybrid AI Memory, Unknown Company = Not recorded, Approve/Reject, and Create draft
    routeParams.id = lenaId;
    currentPath.pathname = `/people/${lenaId}`;
    render(<PersonPage />);
    expect(screen.getByLabelText("Demo guide: Step 3 of 4 · Memory")).toBeTruthy();
    const recordedDetails = screen.getByLabelText("Recorded details");
    expect(within(recordedDetails).getByText("Fintech product")).toBeTruthy();
    expect(within(recordedDetails).getByText("Not recorded")).toBeTruthy();
    expect(screen.getByText("AI suggestions to review (2)")).toBeTruthy();

    // First pending item is reason, second is interest: approve reason, reject interest
    const approveButtons = screen.getAllByRole("button", { name: "Approve" });
    fireEvent.click(approveButtons[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(screen.getByText("Confirmed memory (1)")).toBeTruthy();

    // Create grounded follow-up draft on the real RelationshipFollowUp component
    fireEvent.click(screen.getByRole("button", { name: "Create draft" }));
    const draftBox = screen.getByLabelText("Relationship draft") as HTMLTextAreaElement;
    expect(draftBox.value).toContain("Product & AI Community Night");
    expect(draftBox.value).not.toContain("AI reliability");

    // Step 3 -> Step 4 bridge: clear next-step button appears in top DemoBanner AND inline link below draft
    expect(screen.getByText("Go to Step 4 · Follow-ups →")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next: Step 4 · Open Follow-ups →" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/follow-ups" });
    cleanup();
    navigate.mockClear();

    // Step 4: Follow-ups shows clear final-step finish button, updates to Walkthrough complete on Mark sent, and navigates to /demo/end
    currentPath.pathname = "/follow-ups";
    render(<FollowUpsPage />);
    expect(screen.getByLabelText("Demo guide: Step 4 of 4 · Final step")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Finish walkthrough →" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mark sent" }));
    expect(screen.getByLabelText("Demo guide: Walkthrough complete ✓")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Finish walkthrough →" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/demo/end" });
    cleanup();
    navigate.mockClear();

    // Completion screen (/demo/end) confirms 4 of 4 steps complete and lets reviewer try Nudge for real
    currentPath.pathname = "/demo/end";
    render(<DemoEnd />);
    expect(screen.getByText(/Walkthrough complete · 4 of 4 steps/i)).toBeTruthy();
    expect(screen.getByText("That’s Nudge.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try Nudge for yourself" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/" });

    expect(localStorage.getItem("nudge.v1")).toBe(original);
  });

  it("persists editable Lena capture before continuing", () => {
    const continued = vi.fn(() => {
      expect(read().events[0].conversations[0]).toMatchObject({
        name: "Lena",
        note: "Edited raw note",
        connectionStatus: "LinkedIn",
        eventId: DEMO_EVENT_ID,
      });
    });
    render(
      <ConversationCaptureScreen
        eventId={DEMO_EVENT_ID}
        onBack={vi.fn()}
        onContinue={continued}
        initial={{ name: "Lena", note: DEMO_STORY.note, connectionStatus: "LinkedIn" }}
      />,
    );
    fireEvent.change(screen.getByLabelText("What do you want to remember?"), { target: { value: "Edited raw note" } });
    fireEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(continued).toHaveBeenCalledOnce();
  });

  it("never continues after a failed capture write", () => {
    const continued = vi.fn();
    render(
      <ConversationCaptureScreen
        eventId={DEMO_EVENT_ID}
        onBack={vi.fn()}
        onContinue={continued}
        initial={{ name: "Lena", note: DEMO_STORY.note, connectionStatus: "LinkedIn" }}
      />,
    );
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Unavailable");
    });
    fireEvent.click(screen.getByRole("button", { name: "Save and continue" }));
    expect(continued).not.toHaveBeenCalled();
    expect(read().events[0].conversations).toBeUndefined();
  });
});
