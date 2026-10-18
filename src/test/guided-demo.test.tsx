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
import { DemoDecision } from "@/components/nudge/demo-story";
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
      goal: "Explore career opportunities", challenges: ["Joining an existing group", "Following up afterward"],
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
});
