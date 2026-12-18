import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function VoiceNoteButton({
  value,
  onChange,
  maxLength = 4000,
}: {
  value: string;
  onChange: (nextValue: string) => void;
  maxLength?: number;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef("");
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognitionCtor()));
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        /* ignore cleanup errors */
      }
      recognitionRef.current = null;
    };
  }, []);

  if (!supported) return null;

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  };

  const startListening = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    setVoiceMessage("");

    try {
      recognitionRef.current?.abort();
    } catch {
      /* ignore */
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = (typeof navigator !== "undefined" && navigator.language) || "en-US";
    baseTextRef.current = value;

    recognition.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const segment = event.results[i]?.[0]?.transcript;
        if (segment) parts.push(segment);
      }
      const spoken = parts.join(" ").replace(/\s+/g, " ").trim();
      if (!spoken) return;
      const prefix = baseTextRef.current.trimEnd();
      const combined = prefix ? `${prefix} ${spoken}` : spoken;
      onChangeRef.current(combined.slice(0, maxLength));
    };

    recognition.onerror = (event) => {
      setListening(false);
      const code = event.error ?? "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        setVoiceMessage("Microphone access is blocked. Allow mic permission in your browser, or type below.");
      } else if (code === "no-speech") {
        setVoiceMessage("Didn’t catch any speech. Tap Speak note to try again, or type below.");
      } else if (code === "audio-capture") {
        setVoiceMessage("No microphone was detected on this device.");
      } else if (code !== "aborted") {
        setVoiceMessage("Voice dictation paused. Your note is safe and you can keep typing or try again.");
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setVoiceMessage("Couldn’t start voice dictation in this browser. You can type your note below.");
    }
  };

  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        aria-pressed={listening}
        onClick={listening ? stopListening : startListening}
        className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
          listening
            ? "border-primary bg-primary text-primary-foreground"
            : "border-primary/35 bg-primary/[0.06] text-primary hover:bg-primary/10"
        }`}
      >
        {listening ? (
          <>
            <Square aria-hidden="true" className="h-3 w-3 fill-current" />
            Stop listening
          </>
        ) : (
          <>
            <Mic aria-hidden="true" className="h-3.5 w-3.5" />
            Speak note
          </>
        )}
      </button>
      {listening && (
        <span role="status" className="mt-1 text-[11px] text-primary">
          Listening… speak naturally, then tap Stop.
        </span>
      )}
      {!listening && voiceMessage && (
        <span role="status" className="mt-1 max-w-64 text-right text-[11px] text-muted-foreground">
          {voiceMessage}
        </span>
      )}
    </div>
  );
}
