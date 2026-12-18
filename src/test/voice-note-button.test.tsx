import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VoiceNoteButton } from "@/components/nudge/voice-note-button";

class MockSpeechRecognition {
  static latest: MockSpeechRecognition | null = null;
  continuous = false;
  interimResults = false;
  lang = "";
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error?: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => {
    this.onend?.();
  });
  abort = vi.fn();

  constructor() {
    MockSpeechRecognition.latest = this;
  }
}

function Harness({ initial = "" }: { initial?: string }) {
  const [note, setNote] = useState(initial);
  return (
    <div>
      <VoiceNoteButton value={note} onChange={setNote} />
      <textarea aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} />
    </div>
  );
}

afterEach(() => {
  cleanup();
  MockSpeechRecognition.latest = null;
  delete (window as unknown as Record<string, unknown>)["webkitSpeechRecognition"];
  delete (window as unknown as Record<string, unknown>)["SpeechRecognition"];
});

describe("VoiceNoteButton microphone dictation", () => {
  it("hides cleanly when the browser does not support SpeechRecognition", () => {
    render(<Harness />);
    expect(screen.queryByRole("button", { name: /Speak note/i })).toBeNull();
  });

  it("appends dictated speech onto existing typed notes without overwriting, and releases mic on stop or unmount", () => {
    (window as unknown as Record<string, unknown>)["webkitSpeechRecognition"] = MockSpeechRecognition;

    const { unmount } = render(<Harness initial="Met Anna at Campus Warsaw." />);
    fireEvent.click(screen.getByRole("button", { name: /Speak note/i }));
    expect(MockSpeechRecognition.latest?.start).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: /Stop listening/i })).toBeTruthy();

    act(() => {
      MockSpeechRecognition.latest?.onresult?.({
        results: [
          { isFinal: true, length: 1, 0: { transcript: "We talked about PSD3 checkout flows." } },
          { isFinal: false, length: 1, 0: { transcript: "I promised to send my summary." } },
        ],
      });
    });

    expect((screen.getByLabelText("Note") as HTMLTextAreaElement).value).toBe(
      "Met Anna at Campus Warsaw. We talked about PSD3 checkout flows. I promised to send my summary.",
    );

    fireEvent.click(screen.getByRole("button", { name: /Stop listening/i }));
    expect(MockSpeechRecognition.latest?.stop).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: /Speak note/i })).toBeTruthy();

    // Start again and verify unmount aborts active recognition cleanly
    fireEvent.click(screen.getByRole("button", { name: /Speak note/i }));
    const active = MockSpeechRecognition.latest;
    unmount();
    expect(active?.abort).toHaveBeenCalledOnce();
  });

  it("handles denied microphone permissions gracefully while preserving existing typed notes", () => {
    (window as unknown as Record<string, unknown>)["SpeechRecognition"] = MockSpeechRecognition;

    render(<Harness initial="Keep my existing note safe." />);
    fireEvent.click(screen.getByRole("button", { name: /Speak note/i }));

    act(() => {
      MockSpeechRecognition.latest?.onerror?.({ error: "not-allowed" });
    });

    expect(screen.getByRole("status").textContent).toContain("Microphone access is blocked");
    expect((screen.getByLabelText("Note") as HTMLTextAreaElement).value).toBe("Keep my existing note safe.");
  });
});
