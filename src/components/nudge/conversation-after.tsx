import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { GhostButton, PrimaryButton } from "./ui";
import { actions } from "@/lib/nudge/store";
import { aiGenerate } from "@/lib/nudge/ai.functions";
import { afterContext, FOLLOW_UP_LABELS, NO_COMMITMENT, REVIEW_LABELS, validateDraft, validateReview } from "@/lib/nudge/after-content";
import type { ConversationCapture, FollowUpStatus, NudgeEvent, ReviewFields } from "@/lib/nudge/types";

type View = "detail" | "review" | "edit" | "decision" | "draft" | "review_error" | "draft_error";
const inputClass = "w-full resize-y rounded-lg border border-input bg-card px-4 py-3 text-base leading-relaxed outline-none focus:border-primary";
const fields = Object.keys(REVIEW_LABELS) as (keyof ReviewFields)[];
function ReviewSections({ review }: { review: ReviewFields }) {
  return <div className="space-y-5">{fields.map(key => <section key={key}><h3 className="text-xs font-semibold uppercase text-primary">{REVIEW_LABELS[key]}</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">{review[key]}</p></section>)}</div>;
}
export function ConversationAfter({ capture, event, isDemo, onBusy }: { capture: ConversationCapture; event: NudgeEvent; isDemo: boolean; onBusy: (busy: boolean) => void }) {
  const [view, setView] = useState<View>("detail");
  const [proposal, setProposal] = useState<ReviewFields | null>(null);
  const [sourceNote, setSourceNote] = useState(capture.note);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [terminal, setTerminal] = useState(false);
  const request = useRef(0);
  const section = useRef<HTMLDivElement>(null);
  const initial = useRef(true);
  useEffect(() => { onBusy(view !== "detail" || busy); }, [view, busy, onBusy]);
  useEffect(() => () => { request.current += 1; }, []);
  useEffect(() => { request.current += 1; setBusy(false); setView("detail"); setProposal(null); setError(""); }, [isDemo, capture.id, capture.note]);
  useEffect(() => { if (initial.current) { initial.current = false; return; } section.current?.scrollIntoView?.({ block: "start", behavior: "instant" }); }, [view, busy]);
  async function generate(kind: "review" | "followup") {
    if (busy || terminal) return;
    const token = ++request.current;
    setBusy(true); setError(""); setCopied(false);
    try {
      let parsed: unknown;
      if (isDemo) {
        parsed = kind === "review" ? { discussed: "AI reliability and your project", theyMentioned: "She’d be interested in seeing the project when it’s ready.", commitment: NO_COMMITMENT, possibleNextStep: "Share the project when it’s ready, if you want to.", commitmentEvidence: "", mentionEvidence: "She said she’d like to see it when it’s ready." } : { draft: `Hi ${capture.name}, nice meeting you at ${event.name}. I enjoyed our conversation about AI reliability. Happy to stay in touch.` };
      } else {
        const result = await aiGenerate({ data: { kind, context: afterContext(capture, event, kind === "followup") } });
        if (token !== request.current) return;
        if (!result.ok) { if ("retryable" in result && result.retryable === false) setTerminal(true); throw new Error(result.error); }
        parsed = JSON.parse(result.json);
      }
      if (token !== request.current) return;
      if (kind === "review") { setProposal(validateReview(parsed, capture.note)); setSourceNote(capture.note); setView("review"); }
      else { if (!capture.review) throw new Error("Confirm your review before creating a draft."); setDraft(validateDraft(parsed, capture.review)); setView("draft"); }
    } catch (cause) { if (token !== request.current) return; setError(cause instanceof Error ? cause.message : "Please try again."); setView(kind === "review" ? "review_error" : "draft_error"); }
    finally { if (token === request.current) setBusy(false); }
  }
  function saveStatus(status: FollowUpStatus, nextDraft = capture.followUp?.draft) {
    setError("");
    if (!actions.updateConversation(event.id, capture.id, { followUp: { status, ...(nextDraft !== undefined ? { draft: nextDraft } : {}) } }, isDemo)) { setError("Couldn’t save your changes. Please try again."); return; }
    setView("detail");
  }
  function confirmReview() {
    if (!proposal) return;
    if (!actions.saveConversationReview(event.id, capture.id, { ...proposal, confirmedAt: Date.now() }, sourceNote, isDemo)) { setError("Couldn’t save the review. Your original note is still here. Please try again."); return; }
    setError(""); setView(capture.followUp?.status && capture.followUp.status !== "not_decided" ? "detail" : "decision");
  }
  const back = () => { setError(""); setView("detail"); };
  return <div ref={section} className="mt-7 scroll-mt-6 border-b border-border pb-6">
    {isDemo && <p className="mb-4 text-xs text-muted-foreground">Fixed sample output · Demo</p>}
    {busy ? <p role="status" className="py-8 text-sm text-muted-foreground">{capture.review ? "Creating your draft…" : "Organising your note…"}</p> : view === "detail" ? <>
      {capture.review ? <><h2 className="mb-5 text-lg font-semibold">What mattered</h2><ReviewSections review={capture.review} /><GhostButton className="mt-4" onClick={() => { setProposal({ discussed: capture.review?.discussed ?? "", theyMentioned: capture.review?.theyMentioned ?? "", commitment: capture.review?.commitment ?? "", possibleNextStep: capture.review?.possibleNextStep ?? "" }); setSourceNote(capture.note); setView("edit"); }}>Edit review</GhostButton>
        <h2 className="mt-7 text-xs font-semibold uppercase text-primary">Follow-up</h2><p className="mt-2 text-sm">Follow-up · {FOLLOW_UP_LABELS[capture.followUp?.status ?? "not_decided"]}</p>
        {capture.followUp?.draft !== undefined && <GhostButton className="mt-4" onClick={() => { setDraft(capture.followUp?.draft ?? ""); setView("draft"); }}>View draft</GhostButton>}
        {(!capture.followUp || capture.followUp.status === "not_decided" || capture.followUp.status === "later") && <PrimaryButton className="mt-4" onClick={() => setView("decision")}>Create follow-up</PrimaryButton>}
        {capture.followUp?.status === "draft_ready" && <GhostButton className="mt-3" onClick={() => saveStatus("done")}>Mark as done</GhostButton>}
      </> : <><PrimaryButton onClick={() => void generate("review")} disabled={terminal}>Review conversation</PrimaryButton><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Turn your rough note into what mattered and what may be worth doing next.</p><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Nudge uses AI to organise your note. Review before saving.</p></>}
    </> : view === "review" && proposal ? <><h2 className="text-2xl font-display">What Nudge picked up</h2><p className="mb-6 mt-2 text-sm text-muted-foreground">Check this before saving it as part of the conversation.</p><ReviewSections review={proposal} /><PrimaryButton className="mt-6" onClick={confirmReview}>Looks right</PrimaryButton><GhostButton className="mt-3" onClick={() => setView("edit")}>Edit</GhostButton><GhostButton className="mt-2 border-0 bg-transparent text-muted-foreground" onClick={back}>Back to conversation</GhostButton></> : view === "edit" && proposal ? <form onSubmit={e => { e.preventDefault(); setError(""); setView("review"); }}><h2 className="mb-5 font-display text-2xl">Edit review</h2>{fields.map(key => <label key={key} className="mb-5 block text-sm font-medium">{REVIEW_LABELS[key]}<textarea aria-label={REVIEW_LABELS[key]} rows={3} maxLength={1500} value={proposal[key]} className={`${inputClass} mt-2`} onChange={e => setProposal({ ...proposal, [key]: e.target.value })} /></label>)}<PrimaryButton type="submit" disabled={fields.some(key => !proposal[key].trim())}>Save changes</PrimaryButton><GhostButton type="button" className="mt-3" onClick={() => setView("review")}>Cancel</GhostButton></form> : view === "decision" ? <><h2 className="font-display text-2xl">Keep this going?</h2><p className="mb-6 mt-2 text-sm text-muted-foreground">Not every conversation needs a follow-up.</p><PrimaryButton onClick={() => void generate("followup")} disabled={terminal}>Yes, I’d like to follow up</PrimaryButton><GhostButton className="mt-3" onClick={() => saveStatus("later")}>Maybe later</GhostButton><GhostButton className="mt-3" onClick={() => saveStatus("no_follow_up")}>No follow-up needed</GhostButton><GhostButton className="mt-2 border-0 bg-transparent text-muted-foreground" onClick={back}>Back to conversation</GhostButton></> : view === "draft" ? <><h2 className="break-words font-display text-2xl">Follow up with {capture.name}</h2><p className="mb-4 mt-2 text-xs text-muted-foreground">Draft · Review before using</p><label className="sr-only" htmlFor="follow-up-draft">Follow-up draft</label><textarea id="follow-up-draft" rows={9} maxLength={3000} className={inputClass} value={draft} onChange={e => { setDraft(e.target.value); setCopied(false); }} /><div className="mt-4 grid grid-cols-2 gap-3"><GhostButton disabled={!draft.trim()} className="flex min-h-11 items-center justify-center gap-2" onClick={async () => { try { await navigator.clipboard.writeText(draft); setCopied(true); setError(""); } catch { setError("Couldn’t copy. You can select and copy the draft yourself."); } }}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy"}</GhostButton><PrimaryButton disabled={!draft.trim()} onClick={() => saveStatus("draft_ready", draft)}>Save draft</PrimaryButton></div><p className="mt-3 text-xs text-muted-foreground">Nothing is sent automatically.</p><GhostButton className="mt-3 border-0 bg-transparent text-muted-foreground" onClick={back}>Back to conversation</GhostButton></> : view === "review_error" || view === "draft_error" ? <><h2 className="font-display text-2xl">{view === "review_error" ? "Couldn’t organise this note right now." : "Couldn’t create a draft right now."}</h2>{view === "review_error" && <p className="mt-3 text-sm text-muted-foreground">Your original note is safely saved.</p>}{!terminal && <PrimaryButton className="mt-5" onClick={() => void generate(view === "review_error" ? "review" : "followup")}>Try again</PrimaryButton>}{view === "draft_error" && <GhostButton className="mt-3" onClick={() => { setDraft(""); setError(""); setView("draft"); }}>Write my own</GhostButton>}<GhostButton className="mt-3" onClick={back}>Back to conversation</GhostButton></> : null}
    {error && <p role="alert" className="mt-4 break-words text-sm text-muted-foreground">{error}</p>}
  </div>;
}
