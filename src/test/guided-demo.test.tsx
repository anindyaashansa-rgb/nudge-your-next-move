import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => ({}) }),
  Link: ({children}: {children: ReactNode}) => <a>{children}</a>,
  useNavigate: () => navigate,
  useRouterState: ({select}: {select: (s: {location: {pathname: string}}) => unknown}) => select({location: {pathname: "/onboarding"}}),
}));
import { actions } from "@/lib/nudge/store";
import { DEMO_EVENT_ID, DEMO_STORY } from "@/lib/nudge/demo";
import { ConversationCaptureScreen } from "@/components/nudge/conversation-capture";
import { DemoAfter, DemoDecision, DemoEnd, DemoFollowUp } from "@/components/nudge/demo-story";
import { Route } from "@/routes/onboarding";
const Onboarding = Route.options.component as ComponentType;
const read = () => JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}");
beforeEach(() => { actions.exitDemo(); actions.startDemo(); navigate.mockClear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); actions.exitDemo(); });
describe("guided demo uses real interactions", () => {
  it("keeps all canonical Maya answers through explicit onboarding completion", () => {
    const original = localStorage.getItem("nudge.v1");
    render(<Onboarding />);
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Continue to Maya’s event" }));
    expect(read().profile).toMatchObject({
      stage: "In transition", industry: "Product", specialty: "Fintech",
      goal: "Explore career opportunities", challenges: ["Joining an existing group", "Following up and staying in touch"],
      location: "Warsaw, Poland", placeTenure: "Just getting started",
    });
    expect(navigate).toHaveBeenCalledWith({ to: "/demo/event" });
    expect(localStorage.getItem("nudge.v1")).toBe(original);
  });
  it("requires explicit onboarding continuation and stores changed answers only in demo", () => {
    const original = localStorage.getItem("nudge.v1");
    render(<Onboarding />);
    fireEvent.click(screen.getByRole("radio", {name: /Working professional/}));
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", {name: "Continue"}));
    fireEvent.change(screen.getByLabelText("Industry or specialty"), {target: {value: "Healthcare"}});
    for (let i=0;i<3;i++) fireEvent.click(screen.getByRole("button", {name: "Continue"}));
    fireEvent.click(screen.getByRole("button", {name: "Continue to Maya’s event"}));
    expect(read().profile).toMatchObject({stage: "Working professional", industry: "Product", specialty: "Healthcare", location: "Warsaw, Poland"});
    expect(navigate).toHaveBeenCalledWith({to: "/demo/event"});
    expect(localStorage.getItem("nudge.v1")).toBe(original);
  });
  it("persists editable Lena capture before continuing to After", () => {
    const continued = vi.fn(() => {
      expect(read().events[0].conversations[0]).toMatchObject({name: "Lena", note: "Edited raw note", connectionStatus: "LinkedIn", eventId: DEMO_EVENT_ID});
    });
    render(<ConversationCaptureScreen eventId={DEMO_EVENT_ID} onBack={vi.fn()} onContinue={continued} initial={{name:"Lena",note:DEMO_STORY.note,connectionStatus:"LinkedIn"}} />);
    fireEvent.change(screen.getByLabelText("What do you want to remember?"), {target:{value:"Edited raw note"}});
    fireEvent.click(screen.getByRole("button", {name:"Save and continue"}));
    expect(continued).toHaveBeenCalledOnce();
  });
  it("never continues after a failed capture write", () => {
    const continued=vi.fn();
    render(<ConversationCaptureScreen eventId={DEMO_EVENT_ID} onBack={vi.fn()} onContinue={continued} initial={{name:"Lena",note:DEMO_STORY.note,connectionStatus:"LinkedIn"}} />);
    vi.spyOn(Storage.prototype,"setItem").mockImplementation(() => {throw new Error("Unavailable");});
    fireEvent.click(screen.getByRole("button", {name:"Save and continue"}));
    expect(continued).not.toHaveBeenCalled();
    expect(read().events[0].conversations).toBeUndefined();
  });
  it.each([["Yes, I’d like to follow up","yes","/demo/follow-up"],["Maybe later","later","/demo/end"],["No follow-up needed","no","/demo/end"]])("keeps %s a real choice", (label,value,destination) => {
    render(<DemoDecision />);
    fireEvent.click(screen.getByRole("button", {name:label}));
    expect(read().demoJourney.followUp).toBe(value);
    expect(navigate).toHaveBeenCalledWith({to:destination});
  });

  it("showcases Hybrid AI Memory on DemoAfter and carries Lena’s approved memory & draft into People and Follow-ups on Explore Nudge", () => {
    const original = localStorage.getItem("nudge.v1");
    actions.captureConversation(DEMO_EVENT_ID, {
      name: "Lena",
      note: DEMO_STORY.note,
      connectionStatus: "LinkedIn",
    });

    render(<DemoAfter />);
    expect(screen.getByText(/Not recorded \(never guessed\)/i)).toBeTruthy();
    expect(screen.getByText("No explicit commitment recorded.")).toBeTruthy();

    // Dismiss the first suggestion (Shared interest) and keep the follow-up reason approved
    const dismissButtons = screen.getAllByRole("button", { name: "Dismiss" });
    fireEvent.click(dismissButtons[0]!);
    fireEvent.click(screen.getByRole("button", { name: /Save to Lena’s memory & continue/i }));
    expect(navigate).toHaveBeenCalledWith({ to: "/demo/decision" });

    const lenaAfterMemory = read().people?.[0];
    expect(lenaAfterMemory?.role).toBe("Fintech product");
    expect(lenaAfterMemory?.company).toBeNull();
    expect(lenaAfterMemory?.memory.find((m: { category: string }) => m.category === "interest")?.decision).toBe("rejected");
    expect(lenaAfterMemory?.memory.find((m: { category: string }) => m.category === "reason")?.decision).toBe("approved");

    cleanup();
    render(<DemoDecision />);
    fireEvent.click(screen.getByRole("button", { name: "Yes, I’d like to follow up" }));

    cleanup();
    render(<DemoFollowUp />);
    expect(screen.getByText(/Grounded in Maya’s approved reason/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Draft — review before sending/i), {
      target: { value: "Hi Lena — edited follow-up draft from Maya." },
    });

    cleanup();
    navigate.mockClear();
    render(<DemoEnd />);
    fireEvent.click(screen.getByRole("button", { name: "Explore Nudge" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/conversations", search: {} });

    const finalDemo = read();
    expect(finalDemo.demoJourney.mode).toBe("explore");
    expect(finalDemo.people?.[0]?.followUp).toMatchObject({
      status: "draft_ready",
      draft: "Hi Lena — edited follow-up draft from Maya.",
    });
    expect(localStorage.getItem("nudge.v1")).toBe(original);
  });
});
