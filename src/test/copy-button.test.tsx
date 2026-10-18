import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "@/components/nudge/ui";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("copy preserves user control", () => {
  it("copies the exact draft only after a deliberate click and confirms successful copying", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<CopyButton text="Hi Lena, I enjoyed our conversation." />);
    expect(writeText).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Hi Lena, I enjoyed our conversation."));
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
  });

  it("does not claim success when clipboard access is denied and allows retry", async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error("Denied")).mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<CopyButton text="My draft" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await screen.findByRole("status");
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await screen.findByRole("button", { name: "Copied" });
    expect(writeText).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("status")).toBeNull();
  });
});