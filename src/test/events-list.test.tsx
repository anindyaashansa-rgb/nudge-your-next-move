import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const remove = vi.hoisted(() => vi.fn(() => true));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock("@/lib/nudge/store", () => ({ actions: { deleteEvent: remove, updateEvent: vi.fn(), setActive: vi.fn() } }));
import { EventsList } from "@/components/nudge/events-list";

afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("event deletion", () => {
  it("requires explicit confirmation before deleting an event", async () => {
    render(<EventsList isDemo={false} events={[{ id: "confirmed-event", name: "Community night", type: "Other", steps: 0, createdAt: 1 }]} />);
    const menu = screen.getByRole("button", { name: "More options for Community night" });
    fireEvent.keyDown(menu, { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete event" }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Keep event" }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.keyDown(menu, { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete event" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete event" }));
    expect(remove).toHaveBeenCalledExactlyOnceWith("confirmed-event");
  });
});