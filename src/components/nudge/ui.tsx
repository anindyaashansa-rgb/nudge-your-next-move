import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Check, ChevronDown, ChevronUp, Copy, MessageSquare, UserCircle, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Person } from "@/lib/nudge/types";
import { cn } from "@/lib/utils";
import { actions, useNudge } from "@/lib/nudge/store";

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("font-display text-2xl tracking-tight text-foreground", className)}>Nudge<span className="text-primary">.</span></span>;
}

export function Shell({ children, nav = true, className }: { children: ReactNode; nav?: boolean; className?: string }) {
  const { isDemo } = useNudge();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hasTopDemoBar = isDemo && pathname !== "/demo" && !pathname.startsWith("/demo/");
  return (
    <div className={cn("min-h-screen bg-background text-foreground", className)}>
      <DemoBanner />
      <div className={cn("mx-auto flex min-h-screen max-w-md flex-col px-5", hasTopDemoBar ? "pt-3.5" : "pt-5", nav ? "pb-24" : "pb-6")}>{children}</div>
      {nav && <BottomNav />}
    </div>
  );
}

type DemoGuideContent = {
  step: string;
  summary: ReactNode;
  highlights: string[];
  quickLoadLena?: boolean;
  nextAction?: {
    label: string;
    to: "/follow-ups" | "/demo/end";
  };
};

function resolveDemoGuide(
  pathname: string,
  subview: string | undefined,
  people: Person[],
  hasEventCaptures: boolean,
): DemoGuideContent | null {
  if (pathname === "/demo" || pathname === "/demo/" || pathname.startsWith("/demo/")) return null;
  const hasPeople = people.length > 0;

  if (pathname.startsWith("/onboarding")) {
    return {
      step: "Setup",
      summary: (
        <>
          Maya’s answers are pre-filled. Continue as-is, or change any option to see how Nudge adapts.
        </>
      ),
      highlights: [
        "Your answers shape your intro, conversation starters, and event coaching.",
        "You can skip optional questions anytime without getting stuck.",
      ],
    };
  }

  if (pathname === "/") {
    return {
      step: "Step 1 of 4 · Events",
      summary: hasEventCaptures ? (
        <>
          Lena is now linked to tonight’s meetup. Tap <span className="font-semibold text-foreground">People (1)</span> on the card or{" "}
          <span className="font-semibold text-foreground">Follow-ups</span> below.
        </>
      ) : (
        <>
          Maya added tonight’s meetup. Tap <span className="font-semibold text-foreground">Prep</span> below to see how she gets ready before walking in.
        </>
      ),
      highlights: [
        "Each event card covers all 3 stages: Prep before you go, Coach at the event, and People after you meet.",
        "Tap + Add an event anytime to try pasting a real event description.",
      ],
    };
  }

  if (pathname.startsWith("/prep/")) {
    return {
      step: "Step 1 of 4 · Prep",
      summary: (
        <>
          Try <span className="font-semibold text-foreground">Change</span> on Your aim to see suggestions update, then tap{" "}
          <span className="font-semibold text-foreground">At the event? Open Coach</span> at the bottom.
        </>
      ),
      highlights: [
        "Changing what makes the event feel worthwhile updates your openers, intro, questions, and first move.",
        "Speaker names and session topics are pulled directly from the event description.",
      ],
    };
  }

  if (pathname.startsWith("/room/")) {
    if (subview === "capture") {
      return {
        step: "Step 2 of 4 · Record chat",
        summary: (
          <>
            Maya met Lena and jotted a quick note. Edit it or try <span className="font-semibold text-foreground">Speak note</span>, then tap{" "}
            <span className="font-semibold text-foreground">Save and review in People</span>.
          </>
        ),
        highlights: [
          "Voice-to-text lets you dictate rough notes right after a conversation without storing audio.",
          "Lena’s company is left blank so you can see how Nudge handles missing details on the next screen.",
        ],
      };
    }
    if (subview === "nudge") {
      return {
        step: "Step 2 of 4 · Coach",
        summary: (
          <>
            Try <span className="font-semibold text-foreground">Make it smaller</span> or{" "}
            <span className="font-semibold text-foreground">Try another way</span> to see the step adapt, then tap{" "}
            <span className="font-semibold text-foreground">I tried it</span> below.
          </>
        ),
        highlights: [
          "Make it smaller gives an easier move when a step feels like too much.",
          "Tap Change at the top to see how different moments give different suggestions.",
        ],
      };
    }
    if (subview === "feedback" || subview === "worked") {
      return {
        step: "Step 2 of 4 · Coach",
        summary: (
          <>
            Maya’s opener worked and she chatted with Lena. Tap <span className="font-semibold text-foreground">Record a conversation</span> to save what mattered.
          </>
        ),
        highlights: [
          "Once a real conversation starts, Coach steps out of the way until you’re ready to jot a quick note.",
        ],
      };
    }
    return {
      step: "Step 2 of 4 · Coach",
      summary: (
        <>
          Tap <span className="font-semibold text-foreground">Everyone’s already in groups</span> for a small next step, or{" "}
          <span className="font-semibold text-foreground">Record a conversation</span> after she meets someone.
        </>
      ),
      highlights: [
        "Pick different situations to compare how suggestions and example words change.",
        "Written to feel natural whether you’re new to networking or a senior professional.",
      ],
    };
  }

  if (pathname.startsWith("/people/")) {
    const personId = pathname.slice("/people/".length).split("/")[0];
    const person = people.find((p) => p.id === personId) ?? people[0];
    const pendingCount = person?.memory.filter((m) => !m.stale && m.decision === "pending").length ?? 0;
    const hasApprovedReason =
      person?.memory.some(
        (m) => !m.stale && m.decision === "approved" && (m.category === "reason" || m.category === "commitment"),
      ) ?? false;
    const hasFollowUpReady = Boolean(
      person?.followUp &&
        (person.followUp.draft.trim() ||
          person.followUp.dueDate ||
          person.followUp.status === "no_follow_up" ||
          person.followUp.status === "sent" ||
          person.followUp.status === "replied"),
    );
    const allReviewedNoReason = Boolean(person && pendingCount === 0 && !hasApprovedReason);

    if (hasFollowUpReady || allReviewedNoReason) {
      return {
        step: "Step 3 of 4 · Memory",
        summary: hasFollowUpReady ? (
          <>
            Lena’s follow-up is saved. Next, open <span className="font-semibold text-foreground">Follow-ups</span> for the final step.
          </>
        ) : (
          <>
            Suggestions reviewed. Next, open <span className="font-semibold text-foreground">Follow-ups</span> for the final step.
          </>
        ),
        highlights: [
          "Company stays marked Not recorded because Nudge never guesses details you didn’t write.",
          "Nothing becomes part of your saved memory or message draft unless you approve it.",
        ],
        nextAction: {
          label: "Next: Step 4 · Open Follow-ups →",
          to: "/follow-ups",
        },
      };
    }

    if (pendingCount === 0 && hasApprovedReason) {
      return {
        step: "Step 3 of 4 · Memory",
        summary: (
          <>
            Memory confirmed. Scroll down and tap <span className="font-semibold text-foreground">Create draft</span> under Follow up &amp; reconnect.
          </>
        ),
        highlights: [
          "Company stays marked Not recorded because Nudge never guesses details you didn’t write.",
          "Nothing becomes part of your saved memory or message draft unless you approve it.",
        ],
      };
    }

    return {
      step: "Step 3 of 4 · Memory",
      summary: (
        <>
          <span className="font-semibold text-foreground">Approve</span> or <span className="font-semibold text-foreground">Reject</span> the details pulled from Maya’s note, then tap{" "}
          <span className="font-semibold text-foreground">Create draft</span> below.
        </>
      ),
      highlights: [
        "Company stays marked Not recorded because Nudge never guesses details you didn’t write.",
        "Nothing becomes part of your saved memory or message draft unless you approve it.",
      ],
    };
  }

  if (pathname.startsWith("/conversations")) {
    const anyFollowUpSaved = people.some(
      (p) => Boolean(p.followUp?.draft.trim() || p.followUp?.dueDate || (p.followUp && p.followUp.status !== "not_decided")),
    );
    return {
      step: "Step 3 of 4 · People",
      summary: hasPeople ? (
        <>
          Open <span className="font-semibold text-foreground">Lena</span> to review her memory and create a draft, or move to{" "}
          <span className="font-semibold text-foreground">Follow-ups</span> for Step 4.
        </>
      ) : (
        <>No conversations saved yet. Walk through Events → Coach first, or load Maya’s sample note now.</>
      ),
      highlights: [
        "Original notes and edits are always kept alongside your confirmed takeaways.",
        "Two people with the same name are never merged automatically.",
      ],
      quickLoadLena: !hasPeople,
      ...(anyFollowUpSaved
        ? {
            nextAction: {
              label: "Next: Step 4 · Open Follow-ups →",
              to: "/follow-ups" as const,
            },
          }
        : {}),
    };
  }

  if (pathname.startsWith("/follow-ups")) {
    const hasCompletedAction = people.some(
      (p) =>
        p.followUp?.status === "sent" ||
        p.followUp?.status === "replied" ||
        p.followUp?.status === "no_follow_up" ||
        (p.followUp?.outcomes.length ?? 0) > 0,
    );
    if (hasPeople && hasCompletedAction) {
      return {
        step: "Walkthrough complete ✓",
        summary: (
          <>
            You’ve walked through all 4 steps from Event Prep to Follow-ups. Finish for a quick recap or to try Nudge yourself.
          </>
        ),
        highlights: [
          "Copying a draft never marks a message as sent. You stay in control of what’s sent and done.",
          "Any promise you confirm stays tracked under Open commitments until you mark it done.",
        ],
        nextAction: {
          label: "Finish walkthrough →",
          to: "/demo/end",
        },
      };
    }
    return {
      step: "Step 4 of 4 · Final step",
      summary: hasPeople ? (
        <>
          Try <span className="font-semibold text-foreground">Copy draft</span>,{" "}
          <span className="font-semibold text-foreground">Add to calendar</span>, or{" "}
          <span className="font-semibold text-foreground">Mark sent</span> on Lena below, then wrap up the walkthrough.
        </>
      ) : (
        <>No follow-ups yet. Record Lena in Coach first, or load Maya’s sample note now.</>
      ),
      highlights: [
        "Copying a draft never marks a message as sent. You stay in control of what’s sent and done.",
        "Any promise you confirm stays tracked under Open commitments until you mark it done.",
      ],
      quickLoadLena: !hasPeople,
      ...(hasPeople
        ? {
            nextAction: {
              label: "Finish walkthrough →",
              to: "/demo/end" as const,
            },
          }
        : {}),
    };
  }

  return {
    step: "Sample mode",
    summary: <>Exploring Nudge with Maya’s sample data. Your own device data stays untouched.</>,
    highlights: ["Your notes stay on this device, with backup export and restore in Profile."],
  };
}

export function DemoBanner({ subview }: { subview?: string } = {}) {
  const { isDemo, people, events } = useNudge();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  if (!isDemo) return null;
  const personList = people ?? [];
  const hasEventCaptures = events.some((ev) => (ev.conversations?.length ?? 0) > 0);
  const guide = resolveDemoGuide(pathname, subview, personList, hasEventCaptures);
  if (!guide) return null;

  return (
    <aside
      aria-label={`Demo guide: ${guide.step}`}
      className="sticky top-0 z-30 border-b border-primary/20 bg-background/95 backdrop-blur"
    >
      <div className="bg-primary/[0.06]">
        <div className="mx-auto max-w-md px-5 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                Demo · {guide.step}
              </span>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline"
              >
                {open ? "Hide tips" : "How this works"}
                {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  actions.startDemo();
                  void navigate({ to: "/demo" });
                }}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Restart
              </button>
              <span aria-hidden="true" className="text-border">·</span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  actions.exitDemo();
                  void navigate({ to: "/" });
                }}
                className="font-medium text-primary hover:underline"
              >
                Exit demo
              </button>
            </div>
          </div>

          <p className="mt-1 text-xs leading-snug text-muted-foreground">{guide.summary}</p>

          {guide.nextAction && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  void navigate({ to: guide.nextAction!.to });
                }}
                className="inline-flex min-h-8 items-center rounded-full bg-primary px-3.5 py-1 text-xs font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {guide.nextAction.label}
              </button>
            </div>
          )}

          {guide.quickLoadLena && (
            <button
              type="button"
              onClick={() => {
                const pid = actions.seedDemoLenaPendingMemory();
                if (pid && pathname.startsWith("/conversations")) {
                  void navigate({ to: "/people/$id", params: { id: pid } });
                }
              }}
              className="mt-1.5 inline-flex items-center text-xs font-semibold text-primary hover:underline"
            >
              Load Maya’s sample conversation with Lena →
            </button>
          )}

          {open && (
            <ul className="mt-2 list-disc space-y-1 border-t border-primary/15 pt-2 pl-4 text-[11px] leading-relaxed text-muted-foreground">
              {guide.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}

export function ProfileLink() {
  return <Link to="/profile" aria-label="Profile" title="Profile" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><UserCircle aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} /></Link>;
}

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const items = [
    { to: "/conversations", label: "People", icon: Users, match: (p: string) => p.startsWith("/conversations") || p.startsWith("/people") },
    { to: "/follow-ups", label: "Follow-ups", icon: MessageSquare, match: (p: string) => p.startsWith("/follow-ups") },
    { to: "/", label: "Events", icon: CalendarDays, match: (p: string) => p === "/" || p.startsWith("/events") || p.startsWith("/prep") || p.startsWith("/room") },
  ] as const;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/90 backdrop-blur">
      <div className="mx-auto grid max-w-md grid-cols-3 px-2 pb-[env(safe-area-inset-bottom)]">
        {items.map((it) => {
          const active = it.match(path);
          return (
            <Link key={it.label} to={it.to} search={{}} aria-current={active ? "page" : undefined} className={cn("flex min-h-11 min-w-0 flex-col items-center gap-1 whitespace-nowrap py-3 text-[11px] font-medium transition-colors", active ? "text-primary" : "text-muted-foreground")}>
              <it.icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function OptionButton({ selected, onClick, children, showCheck = false, multiple = false }: { selected?: boolean; onClick: () => void; children: ReactNode; showCheck?: boolean; multiple?: boolean }) {
  return (
    <button
      onClick={onClick}
      role={showCheck ? (multiple ? "checkbox" : "radio") : undefined}
      aria-checked={showCheck ? !!selected : undefined}
      className={cn(
        "w-full rounded-2xl border px-4 py-3 text-left text-[15px] leading-snug transition-all active:scale-[0.98]",
        showCheck && "flex items-center justify-between gap-3",
        selected ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card hover:border-primary/40",
      )}
    >
      {showCheck ? <><span className="min-w-0 flex-1">{children}</span><span className="flex h-5 w-5 shrink-0 items-center justify-center">{selected && <Check aria-hidden="true" className="h-5 w-5 text-primary" />}</span></> : children}
    </button>
  );
}

export function Chip({ selected, onClick, children }: { selected?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2.5 text-sm transition-all active:scale-95",
        selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40",
      )}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({ className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={cn(
        "w-full rounded-2xl bg-primary px-6 py-3.5 text-base font-semibold text-primary-foreground shadow-soft transition-all active:scale-[0.98] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        className,
      )}
    />
  );
}

export function GhostButton({ className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={cn("w-full rounded-2xl border border-border bg-card px-5 py-3 text-[15px] font-medium transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring", className)}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("animate-rise rounded-3xl border border-border bg-card p-4 shadow-soft", className)}>{children}</div>;
}

export function CardLabel({ children }: { children: ReactNode }) {
  return <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-primary">{children}</p>;
}

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <span className="inline-flex shrink-0 flex-col items-end">
    <GhostButton
      aria-label={done ? "Copied" : "Copy"}
      title={done ? "Copied" : "Copy"}
      onClick={async () => {
        setFailed(false);
        setDone(false);
        try {
          if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch {
          setFailed(true);
        }
      }}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border-0 bg-transparent p-0 text-muted-foreground transition hover:bg-muted"
    >
      {done ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
    </GhostButton>
    {failed && <span role="status" className="max-w-36 text-right text-xs text-muted-foreground">Couldn’t copy. Select the text to copy it.</span>}
    </span>
  );
}

export function PrepLine({ text, quiet }: { text: string; quiet?: boolean }) {
  return (
    <div className={cn("flex items-center gap-1 rounded-2xl px-3.5 py-2", quiet ? "bg-muted/60" : "bg-muted")}>
      <p className="flex-1 text-[15px] leading-snug">“{text}”</p>
      <CopyButton text={text} />
    </div>
  );
}
