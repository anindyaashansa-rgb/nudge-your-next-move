import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => ({}) }),
  Link: ({ children, to }: { children: ReactNode; to?: string }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) =>
    select({ location: { pathname: "/profile" } }),
}));

import { DEMO_PROFILE } from "@/lib/nudge/demo";
import { buildFollowUpCalendarIcs } from "@/lib/nudge/relationship-follow-up";
import { actions } from "@/lib/nudge/store";
import type { NudgeState } from "@/lib/nudge/types";
import { Route as ConversationsRoute } from "@/routes/conversations";
import { Route as ProfileRoute } from "@/routes/profile";

const PeoplePage = ConversationsRoute.options.component as ComponentType;
const ProfilePage = ProfileRoute.options.component as ComponentType;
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

describe("Local-first device persistence reassurance & Backup/Restore", () => {
  it("shows a calm dismissible device-storage reassurance card on People after saving the first person", () => {
    actions.recordPersonConversation({ name: "Marta", note: "Met at Warsaw AI Night.", connectionStatus: "LinkedIn" }, false);

    render(<PeoplePage />);
    expect(screen.getByLabelText("Device storage reassurance")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Export a backup anytime in Profile/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    expect(screen.queryByLabelText("Device storage reassurance")).toBeNull();
    expect(localStorage.getItem("nudge.backupNoticeDismissed")).toBe("1");
  });

  it("validates backup JSON strictly, preserves existing data on invalid files, and restores cleanly", () => {
    actions.setProfile(DEMO_PROFILE);
    const eventId = actions.addEvent({ name: "Original Event", type: "Meetup", confirmed: true });
    actions.recordPersonConversation(
      { name: "Piotr", note: "Talked about fintech cards.", connectionStatus: "LinkedIn" },
      false,
      eventId,
      { role: "PM", company: "Revolut" },
    );
    const exportedJson = localStorage.getItem("nudge.v1") ?? "";

    // Invalid backup never overwrites existing data
    expect(actions.restoreBackup("not json").ok).toBe(false);
    expect(actions.restoreBackup(JSON.stringify({ foo: "bar" })).ok).toBe(false);
    expect(read().people?.[0]?.name).toBe("Piotr");

    // Reset device, then restore from backup JSON
    actions.reset();
    expect(read().events).toHaveLength(0);

    const restored = actions.restoreBackup(exportedJson);
    expect(restored).toEqual({ ok: true, peopleCount: 1, eventsCount: 1 });
    expect(read().profile?.location).toBe("Warsaw, Poland");
    expect(read().events[0]?.name).toBe("Original Event");
    expect(read().people?.[0]).toMatchObject({ name: "Piotr", role: "PM", company: "Revolut" });
  });

  it("asks for confirmation in Profile before replacing existing data with a backup file", async () => {
    actions.setProfile(DEMO_PROFILE);
    const backupPayload = JSON.stringify({
      profile: { ...DEMO_PROFILE, location: "Berlin, Germany" },
      events: [{ id: "ev-berlin", name: "Berlin Product Meetup", type: "Meetup", steps: 0, createdAt: 1, confirmed: true }],
      activeEventId: "ev-berlin",
    });

    render(<ProfilePage />);
    const fileInput = screen.getByLabelText("Restore backup file") as HTMLInputElement;
    const file = new File([backupPayload], "nudge-backup.json", { type: "application/json" });
    Object.defineProperty(file, "text", { value: async () => backupPayload });

    fireEvent.change(fileInput, { target: { files: [file] } });

    // Confirmation dialog appears before replacing existing data
    await screen.findByText("Restore from this backup?");
    expect(read().profile?.location).toBe("Warsaw, Poland");

    fireEvent.click(screen.getByRole("button", { name: "Restore backup" }));
    expect(read().profile?.location).toBe("Berlin, Germany");
    expect(read().events[0]?.name).toBe("Berlin Product Meetup");
  });

  it("shares backup via native device share sheet when supported and generates valid .ics calendar reminders", async () => {
    const evId = actions.addEvent({ name: "Warsaw AI Meetup", type: "Meetup", confirmed: true });
    const personId = actions.recordPersonConversation(
      { name: "Lena", note: "We talked about AI reliability. She’d like to see my project.", connectionStatus: "LinkedIn" },
      false,
      evId,
      { role: "Fintech PM", followUpIntent: "yes" },
    );
    const capture = read().events[0]?.conversations?.[0];
    if (!capture) throw new Error("Missing capture");
    actions.addMemory(
      personId,
      capture.id,
      capture.note,
      "Share project once ready.",
      "reason",
      "user",
      false,
      "",
      "approved",
    );
    const person = read().people?.[0];
    if (!person) throw new Error("Missing person");

    const ics = buildFollowUpCalendarIcs(read(), person, "2026-12-22");
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261222T090000");
    expect(ics).toContain("SUMMARY:Follow up with Lena");
    expect(ics).toContain("Share project once ready.");
    expect(ics).toContain("BEGIN:VALARM");

    const shareMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: shareMock });
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });

    render(<ProfilePage />);
    fireEvent.click(screen.getByRole("button", { name: "Send backup to another device" }));
    await screen.findByText(/Backup shared/i);
    expect(shareMock).toHaveBeenCalledTimes(1);
  });
});
