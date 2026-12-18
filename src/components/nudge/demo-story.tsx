import { Link, useNavigate } from "@tanstack/react-router";
import { Check, ExternalLink, Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { DEMO_EVENT, DEMO_EVENT_ID, DEMO_STORY } from "@/lib/nudge/demo";
import { connectionLabel } from "@/lib/nudge/conversation-capture";
import { currentMemory, localMemoryProposals, MEMORY_CATEGORY_LABELS } from "@/lib/nudge/relationship-memory";
import { latestConnectionStatus, linkedInSearchUrl, localOffsetDate, reconnectReasons, relationshipDraft } from "@/lib/nudge/relationship-follow-up";
import type { MemoryItem, NudgeState, Person } from "@/lib/nudge/types";
import { CardLabel, CopyButton, GhostButton, PrimaryButton } from "./ui";

const linkClass = "mt-5 block text-center text-sm font-medium text-primary";

const DEMO_HIGHLIGHTS = [
  ["Event Prep", "Tailored intro, openers, and speaker questions from any event page."],
  ["Event Coach", "Practical next steps for joining groups, keeping chats going, or wrapping up."],
  ["People & Memory", "Voice or text notes organised into takeaways you confirm."],
  ["Follow-ups", "Personal message drafts and reminders so good conversations don’t fade."],
] as const;

type DemoProposal = {
  id: string;
  category: "interest" | "reason" | "commitment";
  text: string;
  quote: string;
  decision: "approved" | "rejected";
};

function defaultLenaProposals(note: string): DemoProposal[] {
  if (note === DEMO_STORY.note) {
    return [
      {
        id: "demo-interest",
        category: "interest",
        text: "Interested in AI reliability in product work.",
        quote: "We talked about AI reliability and my project.",
        decision: "approved",
      },
      {
        id: "demo-reason",
        category: "reason",
        text: "Share Maya’s project with Lena once it’s ready, if Maya wants to.",
        quote: "She said she’d like to see it when it’s ready.",
        decision: "approved",
      },
    ];
  }
  return localMemoryProposals({
    id: "demo-edited",
    eventId: DEMO_EVENT_ID,
    name: "Lena",
    note,
    capturedAt: 0,
    connectionStatus: "LinkedIn",
  }).items.map((item, idx) => ({
    id: `demo-custom-${idx}`,
    category: item.category,
    text: item.text,
    quote: item.quote,
    decision: "approved" as const,
  }));
}

function buildDemoLenaDraft(state: NudgeState, lena: Person | undefined, shortInviteOverride?: boolean): string {
  if (!lena) return DEMO_STORY.draft;
  const approved = currentMemory(state, lena);
  const reason = approved.find((m) => m.category === "reason" || m.category === "commitment");
  if (!reason) return "";

  const interest = approved.find((m) => m.category === "interest");
  const notConnected = shortInviteOverride ?? (latestConnectionStatus(state, lena.id) === "Not yet");

  const isDefaultCanonicalReason = reason.text === "Share Maya’s project with Lena once it’s ready, if Maya wants to.";
  const isDefaultCanonicalInterest = interest?.text === "Interested in AI reliability in product work.";

  if (!notConnected && isDefaultCanonicalReason && isDefaultCanonicalInterest) {
    return DEMO_STORY.draft;
  }
  if (!notConnected && isDefaultCanonicalReason && !interest) {
    return "Hi Lena,\n\nGreat meeting you at Product & AI Community Night. I’m still working on the project we discussed and would be happy to share it once it’s ready.";
  }
  if (notConnected && isDefaultCanonicalReason) {
    return "Hi Lena, great meeting you at Product & AI Community Night. I’d be happy to share the project we talked about once it’s ready. Would be glad to connect here.";
  }

  try {
    return relationshipDraft(state, lena, reason.id, { shortInvite: notConnected });
  } catch {
    return DEMO_STORY.draft;
  }
}

export function DemoEntry() {
  const nav = useNavigate();
  return (
    <div className="my-auto py-2">
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">Interactive demo · Sample data</p>
      <h1 className="mt-1.5 font-display text-[28px] leading-tight sm:text-3xl">Walk through Nudge with Maya</h1>
      <p className="mt-2 text-[15px] leading-snug text-foreground/90">
        Maya is a fintech PM new to Warsaw, heading to{" "}
        <span className="font-semibold text-foreground">Product &amp; AI Community Night</span> on her own.
      </p>
      <ul className="mt-4 space-y-2 rounded-3xl border border-border bg-card px-4 py-3.5 shadow-soft">
        {DEMO_HIGHLIGHTS.map(([label, text]) => (
          <li key={label} className="text-[13.5px] leading-snug text-muted-foreground">
            <span className="font-semibold text-foreground">{label}</span> · {text}
          </li>
        ))}
      </ul>
      <Link
        to="/onboarding"
        className="mt-4 block rounded-2xl bg-primary px-6 py-3.5 text-center font-semibold text-primary-foreground shadow-soft transition-all hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        Start walkthrough
      </Link>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        Takes ~90 seconds · Pre-filled, and you can change any answer
      </p>
      <div className="mt-3 flex flex-col items-center gap-1 border-t border-border pt-3 text-sm">
        <button
          type="button"
          onClick={() => void nav({ to: "/" })}
          className="font-medium text-primary hover:underline"
        >
          Skip setup · Go straight to her event →
        </button>
        <button
          type="button"
          onClick={() => {
            actions.exitDemo();
            void nav({ to: "/" });
          }}
          className="py-1 text-xs text-muted-foreground hover:text-foreground"
        >
          Exit demo
        </button>
      </div>
    </div>
  );
}

export function DemoEvent() {
  return <>
    <p className="text-xs text-muted-foreground">Demo · Sample event</p>
    <h1 className="mt-4 font-display text-3xl">Maya’s event</h1>
    <h2 className="mt-5 font-display text-2xl">{DEMO_EVENT.name}</h2>
    <p className="mt-3 text-[15px]">{DEMO_EVENT.dateText}</p>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{DEMO_EVENT.venue}</p>
    <p className="mt-2 text-sm text-muted-foreground">Language · {DEMO_EVENT.language}</p>
    <p className="mt-3 text-sm text-primary">AI Product · Reliability · Responsible AI</p>
    <p className="mt-5 text-sm text-muted-foreground">Follow Maya from walking into the room to remembering and following up with someone she meets.</p>
    <Link to="/prep/$id" params={{ id: DEMO_EVENT_ID }} className="mt-7 block rounded-2xl bg-primary px-6 py-4 text-center font-semibold text-primary-foreground">See Maya’s quick prep</Link>
    <p className="mt-2 text-center text-xs text-muted-foreground">Sample event already added</p>
  </>;
}

export function DemoDuring() {
  return <>
    <p className="text-xs font-semibold text-primary">2 of 3 · MEET AT THE EVENT</p>
    <h1 className="mt-5 font-display text-3xl">At the event</h1>
    <p className="mt-4 text-[17px] leading-relaxed">Maya has arrived. Most people already seem to be talking in groups.</p>
    <Link to="/room/$id" params={{ id: DEMO_EVENT_ID }} className="mt-7 block rounded-2xl bg-primary px-6 py-4 text-center font-semibold text-primary-foreground">Choose what’s happening</Link>
  </>;
}

export function DemoAfter() {
  const nav = useNavigate();
  const state = useNudge();
  const event = state.events.find(e => e.id === DEMO_EVENT_ID);
  const capture = event?.conversations?.at(-1);
  const activeNote = capture?.note ?? DEMO_STORY.note;
  const changedNote = Boolean(capture && capture.note !== DEMO_STORY.note);

  const [proposals, setProposals] = useState<DemoProposal[]>(() => defaultLenaProposals(activeNote));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const updateProposal = (id: string, patch: Partial<DemoProposal>) => {
    setProposals((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleSaveAndContinue = () => {
    setError("");
    let targetCapture = event?.conversations?.at(-1);
    if (!targetCapture) {
      if (!actions.captureConversation(DEMO_EVENT_ID, { name: "Lena", note: DEMO_STORY.note, connectionStatus: "LinkedIn" }, { role: "Fintech product" })) {
        setError("Couldn’t save on this device. Please try again.");
        return;
      }
      const latestPersonId = actions.latestEventPersonId(DEMO_EVENT_ID);
      targetCapture = latestPersonId
        ? { id: latestPersonId.replace(/^person-/, ""), personId: latestPersonId, eventId: DEMO_EVENT_ID, name: "Lena", note: DEMO_STORY.note, capturedAt: Date.now(), connectionStatus: "LinkedIn" }
        : undefined;
    }

    const personId = targetCapture?.personId ?? actions.latestEventPersonId(DEMO_EVENT_ID);
    if (personId && targetCapture) {
      actions.updatePersonDetails(personId, { role: "Fintech product", company: null }, true);
      for (const proposal of proposals) {
        const hasVerbatimQuote = Boolean(proposal.quote && targetCapture.note.includes(proposal.quote));
        const origin: MemoryItem["origin"] = hasVerbatimQuote ? "inference" : "user";
        actions.addMemory(
          personId,
          targetCapture.id,
          targetCapture.note,
          proposal.text,
          proposal.category,
          origin,
          true,
          hasVerbatimQuote ? proposal.quote : "",
        );
      }
      // Apply exact approve / dismiss decisions onto Lena's Person memory
      const refreshedDemoRaw = sessionStorage.getItem("nudge.demo.v1");
      const refreshedPeople = refreshedDemoRaw ? (JSON.parse(refreshedDemoRaw).people as { id: string; memory: MemoryItem[] }[] | undefined) : undefined;
      const lena = refreshedPeople?.find((p) => p.id === personId);
      if (lena) {
        for (const proposal of proposals) {
          const matched = lena.memory.find(
            (m) => m.origin !== "explicit" && m.category === proposal.category && m.text === proposal.text.trim(),
          );
          if (matched) {
            actions.decideMemory(personId, matched.id, proposal.decision, proposal.text, true);
          }
        }
      }
    }

    const approvedInterest = proposals.find((p) => p.category === "interest" && p.decision === "approved")?.text ?? DEMO_STORY.discussed;
    const approvedReason = proposals.find((p) => p.category === "reason" && p.decision === "approved")?.text ?? "No reason approved yet.";
    const review = {
      discussed: approvedInterest,
      interest: DEMO_STORY.interest,
      commitment: DEMO_STORY.commitment,
      nextStep: approvedReason,
    };

    if (actions.updateEvent(DEMO_EVENT_ID, { demoReview: review })) {
      void nav({ to: "/demo/decision" });
    } else {
      setError("Couldn’t save on this device. Please try again.");
    }
  };

  return <>
    <p className="text-xs font-semibold text-primary">3 of 3 · REMEMBER · HYBRID AI MEMORY</p>
    <h1 className="mt-4 font-display text-3xl">AI organises. Maya decides.</h1>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
      Nudge separates what Maya actually wrote, what wasn’t mentioned, and AI suggestions that need approval.
    </p>
    <p className="mt-3 rounded-xl border border-primary/20 bg-primary/[0.04] px-3 py-2 text-xs leading-relaxed text-muted-foreground">
      <span className="font-semibold text-primary">Interactive demo ·</span> Try editing or dismissing a suggestion below. Dismissed items are excluded from Lena’s follow-up draft on the next screen.
    </p>

    {/* 1. Explicitly recorded */}
    <section aria-label="Explicitly recorded" className="mt-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <CardLabel>Recorded by Maya · Fact</CardLabel>
        <span className="text-xs text-muted-foreground">{connectionLabel(capture?.connectionStatus ?? "LinkedIn")}</span>
      </div>
      <p className="border-l-2 border-primary/40 pl-3 text-sm leading-relaxed text-foreground">“{activeNote}”</p>
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/70 pt-3 text-xs">
        <div>
          <span className="text-muted-foreground">Role</span>
          <p className="mt-0.5 font-medium text-foreground">Fintech product</p>
        </div>
        <div>
          <span className="text-muted-foreground">Company</span>
          <p className="mt-0.5 italic text-muted-foreground">Not recorded (never guessed)</p>
        </div>
      </div>
    </section>

    {/* 2. AI suggestions requiring user approval */}
    <section aria-label="AI suggestions to review" className="mt-5 space-y-3">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">AI suggestions · Approve, edit, or dismiss</h2>
        {changedNote && (
          <p className="mt-1 text-xs text-muted-foreground">
            Updated from your edited note using verbatim quotes only.
          </p>
        )}
      </div>

      {proposals.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Your edited note is brief, so Nudge didn’t invent extra suggestions. Your original note is preserved above.
        </div>
      ) : (
        proposals.map((item) => (
          <article
            key={item.id}
            className={`rounded-2xl border p-4 transition-colors ${
              item.decision === "approved" ? "border-primary/35 bg-primary/[0.04]" : "border-border bg-card opacity-75"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                {MEMORY_CATEGORY_LABELS[item.category]}
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                {item.decision === "approved" ? "Approved" : "Dismissed"}
              </span>
            </div>

            {editingId === item.id ? (
              <div className="mt-2 space-y-2">
                <textarea
                  aria-label={`Edit ${MEMORY_CATEGORY_LABELS[item.category]}`}
                  rows={2}
                  maxLength={400}
                  value={item.text}
                  onChange={(e) => updateProposal(item.id, { text: e.target.value })}
                  className="w-full rounded-xl border border-input bg-background p-2.5 text-sm outline-none focus:border-primary"
                />
                <GhostButton
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="min-h-9 w-auto px-3 py-1.5 text-xs"
                >
                  Done editing
                </GhostButton>
              </div>
            ) : (
              <p className="mt-1.5 text-sm leading-relaxed text-foreground">{item.text}</p>
            )}

            {item.quote && (
              <p className="mt-2 border-l-2 border-border pl-2.5 text-xs text-muted-foreground">
                From note: “{item.quote}”
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={item.decision === "approved"}
                onClick={() => updateProposal(item.id, { decision: "approved" })}
                className={`inline-flex min-h-9 items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  item.decision === "approved"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:border-primary/40"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => setEditingId(editingId === item.id ? null : item.id)}
                className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
              <button
                type="button"
                aria-pressed={item.decision === "rejected"}
                onClick={() => updateProposal(item.id, { decision: "rejected" })}
                className={`inline-flex min-h-9 items-center rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  item.decision === "rejected"
                    ? "border-foreground/40 bg-muted text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                Dismiss
              </button>
            </div>
          </article>
        ))
      )}
    </section>

    {/* 3. Responsible AI commitment safeguard */}
    <section aria-label="Commitment safeguard" className="mt-4 rounded-2xl border border-border bg-card p-4">
      <CardLabel>Your commitment · Safeguard</CardLabel>
      <p className="text-sm font-semibold">{DEMO_STORY.commitment}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Lena expressed interest in seeing the project, not a deadline. Nudge never turns someone else’s interest into a promise from you.
      </p>
    </section>

    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <PrimaryButton
      className="mt-6"
      disabled={proposals.some((p) => p.decision === "approved" && !p.text.trim())}
      onClick={handleSaveAndContinue}
    >
      Save to Lena’s memory & continue
    </PrimaryButton>
  </>;
}

export function DemoDecision() {
  const nav = useNavigate();
  const state = useNudge();
  const { demoJourney } = state;
  const [error, setError] = useState("");
  const choose = (followUp: "yes" | "later" | "no") => {
    const lena = state.people?.find((p) => p.name === "Lena") ?? state.people?.[0];
    if (lena) {
      const reason = reconnectReasons(state, lena)[0];
      if (followUp === "yes") {
        const dynamicDraft = buildDemoLenaDraft(state, lena);
        if (reason && dynamicDraft) {
          actions.updateEvent(DEMO_EVENT_ID, { demoFollowUp: dynamicDraft });
        }
        actions.saveRelationshipFollowUp(
          lena.id,
          {
            dueDate: localOffsetDate(2),
            status: reason ? "draft_ready" : "later",
            ...(reason ? { reasonId: reason.id, draft: dynamicDraft } : { reasonId: null, draft: "" }),
          },
          true,
        );
      } else if (followUp === "later") {
        actions.saveRelationshipFollowUp(lena.id, { dueDate: null, status: "later" }, true);
      } else {
        actions.saveRelationshipFollowUp(lena.id, { dueDate: null, status: "no_follow_up", draft: "", reasonId: null }, true);
      }
    }
    if (actions.updateDemoJourney({ followUp })) void nav({ to: followUp === "yes" ? "/demo/follow-up" : "/demo/end" });
    else setError("Couldn’t save your choice. Please try again.");
  };
  return <>
    <p className="text-xs font-semibold text-primary">3 of 3 · FOLLOW UP</p>
    <h1 className="mt-5 font-display text-3xl">Keep this going?</h1>
    <p className="mt-2 text-sm text-muted-foreground">
      Nudge never assumes you want further contact — you choose whether and when to reconnect.
    </p>
    <div className="mt-6 space-y-3">
      <GhostButton onClick={() => choose("yes")} className={demoJourney?.mode === "guided" ? "border-primary/50 bg-primary/5" : ""}>Yes, I’d like to follow up</GhostButton>
      <GhostButton onClick={() => choose("later")}>Maybe later</GhostButton>
      <GhostButton onClick={() => choose("no")}>No follow-up needed</GhostButton>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </>;
}

export function DemoFollowUp() {
  const state = useNudge();
  const { events } = state;
  const event = events.find(e => e.id === DEMO_EVENT_ID);
  const lena = state.people?.find((p) => p.name === "Lena") ?? state.people?.[0];
  const approvedReason = lena ? reconnectReasons(state, lena)[0] : undefined;
  const contactStatus = lena ? latestConnectionStatus(state, lena.id) : "LinkedIn";
  const notConnected = contactStatus === "Not yet";
  const computedFallbackDraft = lena ? buildDemoLenaDraft(state, lena, notConnected) : DEMO_STORY.draft;
  const draft = lena
    ? (lena.followUp?.draft ?? computedFallbackDraft)
    : (event?.demoFollowUp ?? DEMO_STORY.draft);
  const input = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState("");

  const handleDraftChange = (nextDraft: string) => {
    const okEvent = actions.updateEvent(DEMO_EVENT_ID, { demoFollowUp: nextDraft });
    const okPerson = lena
      ? actions.saveRelationshipFollowUp(
          lena.id,
          {
            draft: nextDraft,
            status: nextDraft.trim() ? "draft_ready" : "later",
            dueDate: lena.followUp?.dueDate ?? localOffsetDate(2),
            ...(approvedReason ? { reasonId: approvedReason.id } : {}),
          },
          true,
        )
      : true;
    if (!okEvent || !okPerson) setError("Couldn’t save the draft on this device.");
    else setError("");
  };

  const switchDemoConnection = (nextStatus: "LinkedIn" | "Not yet") => {
    if (!lena) return;
    actions.updatePersonConnection(lena.id, nextStatus, true);
    const nextText = buildDemoLenaDraft(state, lena, nextStatus === "Not yet");
    handleDraftChange(nextText);
  };

  return <>
    <p className="text-xs font-semibold text-primary">3 of 3 · FOLLOW UP</p>
    <h1 className="mt-4 font-display text-3xl">Follow up with Lena</h1>
    <p className="mt-2 rounded-xl border border-primary/20 bg-primary/[0.04] px-3 py-2 text-xs leading-relaxed text-muted-foreground">
      <span className="font-semibold text-primary">Interactive demo ·</span> Switch how Maya & Lena connected below to see Nudge adapt between a full message and a short LinkedIn invite note.
    </p>

    {lena && (
      <div className="mt-4 space-y-2">
        <div role="group" aria-label="How Maya and Lena connected" className="grid grid-cols-2 gap-2">
          <GhostButton
            type="button"
            aria-pressed={!notConnected}
            onClick={() => switchDemoConnection("LinkedIn")}
            className={`min-h-10 rounded-xl px-3 py-2 text-xs ${!notConnected ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground"}`}
          >
            Connected on LinkedIn
          </GhostButton>
          <GhostButton
            type="button"
            aria-pressed={notConnected}
            onClick={() => switchDemoConnection("Not yet")}
            className={`min-h-10 rounded-xl px-3 py-2 text-xs ${notConnected ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground"}`}
          >
            Not connected yet
          </GhostButton>
        </div>
        {notConnected && (
          <a
            href={linkedInSearchUrl(lena)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/[0.06] px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
          >
            Find Lena on LinkedIn
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    )}

    {approvedReason ? (
      <div className="mt-4 rounded-2xl border border-primary/25 bg-primary/[0.05] px-3.5 py-3 text-xs">
        <span className="font-semibold uppercase tracking-[0.08em] text-primary">Grounded in Maya’s approved reason</span>
        <p className="mt-1 text-sm text-foreground">{approvedReason.text}</p>
      </div>
    ) : lena ? (
      <p className="mt-3 rounded-2xl border border-border bg-card px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        You dismissed the suggested follow-up reason on the previous step, so Nudge didn’t generate an ungrounded draft. You can still write a custom note below if you have a genuine reason.
      </p>
    ) : null}

    <label htmlFor="demo-follow-up" className="mt-5 block text-sm font-semibold text-primary">Draft — review before sending</label>
    <textarea
      ref={input}
      id="demo-follow-up"
      value={draft}
      onChange={(e) => handleDraftChange(e.target.value)}
      rows={notConnected ? 4 : 7}
      maxLength={2000}
      placeholder={approvedReason ? undefined : "Optional custom message…"}
      className="mt-2.5 w-full resize-y rounded-xl border border-border bg-card p-4 text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/30"
    />
    <div className="mt-2 flex items-center justify-between">
      <GhostButton className="w-auto border-0 bg-transparent px-0 text-sm text-primary" onClick={() => input.current?.focus()}>
        Edit
      </GhostButton>
      <CopyButton text={draft} />
    </div>
    <p className="mt-2 text-xs text-muted-foreground">Nothing is sent automatically · Copying does not mark this as sent.</p>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <Link to="/demo/next-time" className={linkClass}>See what Nudge keeps for next time</Link>
    <Link to="/demo/end" className="mt-6 block rounded-2xl bg-primary px-6 py-4 text-center font-semibold text-primary-foreground">Finish demo</Link>
  </>;
}

export function DemoNextTime() {
  const { events } = useNudge();
  const approved = events.find(e => e.id === DEMO_EVENT_ID)?.demoReflectionApproved;
  const [error, setError] = useState("");
  return <>
    <p className="text-xs text-muted-foreground">Sample reflection · Demo</p>
    <h1 className="mt-4 font-display text-3xl">For next time</h1>
    <section className="mt-6"><CardLabel>What worked</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.worked}</p></section>
    <section className="mt-6"><CardLabel>Try next time</CardLabel><p className="text-[15px] leading-relaxed">{DEMO_STORY.nextTime}</p></section>
    <PrimaryButton className="mt-7" onClick={() => { if (!actions.updateEvent(DEMO_EVENT_ID, { demoReflectionApproved: true })) setError("Couldn’t save on this device."); }}>{approved ? <><Check className="mr-2 inline h-4 w-4" />Saved for Maya’s next event</> : "Keep this for next time"}</PrimaryButton>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <Link to="/demo/follow-up" className={linkClass}>Back to the follow-up</Link>
    <Link to="/demo/end" className={linkClass}>Finish demo</Link>
  </>;
}

export function DemoEnd() {
  const nav = useNavigate();
  const state = useNudge();
  const [error, setError] = useState("");

  const handleExplore = () => {
    setError("");
    // If a reviewer jumped straight to DemoEnd without capturing Lena, seed Lena's sample record in demo storage so People & Follow-ups are ready to explore.
    if (!(state.people?.length)) {
      if (actions.captureConversation(DEMO_EVENT_ID, { name: "Lena", note: DEMO_STORY.note, connectionStatus: "LinkedIn" }, { role: "Fintech product", followUpIntent: state.demoJourney?.followUp ?? "yes" })) {
        const personId = actions.latestEventPersonId(DEMO_EVENT_ID);
        const raw = sessionStorage.getItem("nudge.demo.v1");
        const capture = raw ? JSON.parse(raw).events?.[0]?.conversations?.at(-1) : undefined;
        if (personId && capture) {
          actions.addMemory(personId, capture.id, capture.note, "Interested in AI reliability in product work.", "interest", "inference", true, "We talked about AI reliability and my project.");
          actions.addMemory(personId, capture.id, capture.note, "Share Maya’s project with Lena once it’s ready, if Maya wants to.", "reason", "inference", true, "She said she’d like to see it when it’s ready.");
          const afterAdd = JSON.parse(sessionStorage.getItem("nudge.demo.v1") ?? "{}");
          const lena = (afterAdd.people as { id: string; memory: MemoryItem[] }[] | undefined)?.find((p) => p.id === personId);
          for (const item of lena?.memory ?? []) {
            if (item.origin !== "explicit") actions.decideMemory(personId, item.id, "approved", item.text, true);
          }
          const reasonId = lena?.memory.find((m) => m.category === "reason")?.id;
          if (reasonId && state.demoJourney?.followUp !== "no") {
            actions.saveRelationshipFollowUp(personId, { reasonId, draft: DEMO_STORY.draft, status: "draft_ready", dueDate: localOffsetDate(2) }, true);
          }
        }
      }
    }
    if (actions.updateDemoJourney({ mode: "explore" })) {
      void nav({ to: "/conversations", search: {} });
    } else {
      setError("Couldn’t save on this device. Please try again.");
    }
  };

  return (
    <div className="my-auto py-2">
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">Walkthrough complete · 4 of 4 steps</p>
      <h1 className="mt-1.5 font-display text-[28px] leading-tight sm:text-3xl">That’s Nudge.</h1>
      <p className="mt-2 text-[15px] leading-snug text-foreground/90">
        From walking into an event on your own to following up with real context.
      </p>
      <ul className="mt-4 space-y-2 rounded-3xl border border-border bg-card px-4 py-3.5 shadow-soft">
        {DEMO_HIGHLIGHTS.map(([label, text]) => (
          <li key={label} className="flex items-start gap-2 text-[13.5px] leading-snug text-muted-foreground">
            <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              <span className="font-semibold text-foreground">{label}</span> · {text}
            </span>
          </li>
        ))}
      </ul>
      <PrimaryButton
        className="mt-5"
        onClick={() => {
          actions.exitDemo();
          void nav({ to: "/" });
        }}
      >
        Try Nudge for yourself
      </PrimaryButton>
      <GhostButton className="mt-2.5" onClick={handleExplore}>
        Keep exploring Maya’s sample
      </GhostButton>
      {error && <p role="alert" className="mt-2.5 text-sm text-destructive">{error}</p>}
      <div className="mt-3 flex flex-col items-center border-t border-border pt-3">
        <button
          type="button"
          onClick={() => {
            actions.startDemo();
            void nav({ to: "/demo" });
          }}
          className="py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          Restart walkthrough
        </button>
        <p className="mt-1 text-center text-[11px] text-muted-foreground">
          Everything in the walkthrough used fictional sample data.
        </p>
      </div>
    </div>
  );
}
