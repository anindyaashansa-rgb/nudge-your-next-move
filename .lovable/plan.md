# Nudge fellowship audit and approval plan

## Recommendation / evidence

Build **person-centred, browser-local hybrid relationship memory** on the existing app, not a synced CRM. Preserve event support; foreground Capture → Organise → Reconnect → History.

Assume three focused working days (24 hours); actual deadline unknown. Below 12 hours, deliver approval states, a person timeline and fictional demonstration only. No code/database/configuration/settings changes or paid AI calls occurred; this plan is the sole file written. Source/tools inspected; tests not rerun. Logs unavailable; HTTP 200 is not flow verification. Database reads failed twice; live schema/grants/pause/health unverified.

## 1. Architecture and journeys

React 19, TanStack Start/Router, Tailwind 4, Vite 8.1.5. `router.tsx`: routing/query context; `__root.tsx`: shell/fonts/errors; `store.ts`: browser external state, not database queries.

- `/`: Welcome/Events (`EventsList`); `/onboarding`: five stages/review/edit.
- `/events/new`: paste/manual/extract/Quick check/intention/fallback prep/AI tailoring. No screenshot UI or URL fetching.
- `/prep[/ $id]`: event selection/prep/edit/copy/save; `/room[/ $id]`: situations/adaptation/feedback/safety/capture (`ConversationCaptureScreen`). Actual paths: `/prep`, `/prep/$id`, `/room`, `/room/$id`.
- `/conversations`: event-grouped/filterable notes; `/conversations/$id` (`conversations_.$id.tsx`): edit/delete/review/confirm/choice/draft/Done (`ConversationAfter`).
- `/profile`, `/privacy`: context/settings/reset/notice.
- `/demo` children index/event/during/after/decision/follow-up/next-time/end: guarded Maya story, reused onboarding/prep/room/capture; `demo-story.tsx` After/reflection fixed and illustrative.

Helpers in `src/lib/nudge/`: content, event-input/timing, room-content, active-event, prep-tailoring, conversation-capture, after-content, demo, store. Components: `src/components/nudge/`.

## 2. Preserve

Preserve optional onboarding/any-city/profile edits, event review/timing/selection/filters, fallback prep/late-AI edit protection, calm coaching/smaller/safety steps, raw capture, editable approved review/drafts, Copy ≠ sent/done, confirmed deletion/reset, four tabs/Profile and isolated AI-free demo. Existing tests cover these intentions, not a fresh pass.

## 3. Models / persistence

`types.ts`: Profile; NudgeEvent owns Prep/captures; capture has IDs/name/note/time/connection status/review/follow-up. **No person entity.**

`localStorage: nudge.v1` holds all real product records/active selection; `nudge.theme` appearance. `sessionStorage: nudge.demo.v1`: fictional progress survives tab reload, not session closure. Pending review/tailoring are memory-only.

Server handles AI. Repository migration/generated types describe `public.ai_gateway_state` only: global 402/403 pause status/message/time, RLS enabled, service-role access. No product-record database writes found; live inventory unavailable.

Different browser/device/origin starts empty; preview/published separate. No sync/backup/export/cross-tab conflict handling. Browser users/scripts can read records.

## 4. AI / costs / reliability

`ai.functions.ts`: public POST aiGenerate; intros (no UI caller found), parse/prep/nudge/review/followup. Raw Lovable Gateway Responses fetch requests **openai/gpt-6-astra**, streaming, low reasoning, strict JSON schemas, store:false. Requested provider/model known; downstream routing/availability unverified. Managed LOVABLE_API_KEY configured; no separate provider key needed.

Inputs: context ≤12,000 characters; parse-only image ≤7.1 million characters. Calm/untrusted-input/no-enrichment prompts. Payloads: extraction source; prep profile/confirmed event/4,000 source characters; room situation/profile/event; review note/name/event; draft adds confirmed review.

Validation: extraction Zod/evidence, room Zod/effort, review strings/quoted evidence, draft length/promise regex; prep lacks full runtime validation. Failures retain inputs with manual/fallback/retry paths. Database failure blocks all AI; 402/403 globally pauses indefinitely; 429/5xx retry. Prep’s 20-second race does not cancel work. Stream collected, not progressively displayed. No output cap/quota/auth requirement; start.ts token attachment/CSRF is not authorisation.

**Billing:** 4.00 shared workspace credits spendable for AI, not reserved. No gateway requests in queried window; not proof of free calls. Model pricing/token cost unverified; AI and hosting consume usage. Fixed demo uses no AI; no purchases assumed.

## 5. Exact gaps

Events-first home/story; no person overview/identity/repeated-interaction timeline. Four review strings approved together; no persisted explicit/inferred/unknown provenance or individual rejection history. Quote presence does not prove an interpretation.

editConversation replaces notes; no original/revisions. Confirmed review/draft survives source edits; review edits overwrite prior confirmation. Commitment validator can accept unrelated promise text with genuine promise evidence; mention checks quote presence, not attribution. Topics/next steps lack equivalent checks; draft regex misses obligations/completion claims.

Drafts consume raw notes/review without rejected/stale exclusion or supported-reason/no-reason decision. Done lacks outcome/time; reminders/replies/later interactions absent.

## 6. Privacy/security blockers

Public AI lacks authorisation/quota/cost gate: callers could spend credits/trigger global pause. Hiding controls is insufficient.

Published public, updated 18 October 2026; **visitor analytics/click tracking enabled**, not specifically explained in notice. Published parity unverified; principal scans stale despite no findings.

Risks: third-party sensitive notes, unencrypted storage, error reporting, oversized notes, silent profile/event/demo save failures, stale context/outages and Google Fonts requests. Controller/contact/legal basis/third-party notice/retention/AI training/countries/contracts/transfers unresolved. Reset cannot delete logs. **Not GDPR-certified**; prefer fictional public data.

## 7. Implementation after approval

Helper paths mean `src/lib/nudge/`; components mean `src/components/nudge/`.

### P0: memory — 6–8 hours

`types.ts`, `store.ts`; new `relationship-memory.ts`/tests: Person, capture personId, original/revisions; items with source capture/revision/quote, explicit/inference/user origin, pending/approved/rejected decision, timestamps/supersession. Automatically organise direct fields/verbatim factual excerpts only; paraphrases/common ground/commitments/actions require approval. Unknown remains null. Quote presence cannot confirm interpretation.

Idempotent migration preserves IDs/records; legacy people remain separate until deliberately linked. Legacy approved reviews remain summaries, not explicit facts. Source edits flag dependent memory/drafts stale for reapproval. Persist before success; no automatic name merges/overwrites.

`after-content.ts`, `conversation-after.tsx`; new `relationship-memory-review.tsx`: facts/suggestions/unknown, item approve/edit/reject, original/review access retained.

### P0: people/history/reconnect — 5–7 hours

`src/routes/conversations.tsx`, new `relationship-list.tsx`, `src/routes/people.$id.tsx`: person overview in existing Conversations tab, latest encounter/pending review/due follow-up and dated source-linked timeline. Preserve event filter; explicit same/new-person selection.

`conversation-capture.tsx`, new `relationship-capture.tsx`, `store.ts`: retain quick capture; person detail adds later interaction without current event, optional event link; no duplicated captures.

`after-content.ts`, `ai.functions.ts`, `conversation-after.tsx`: draft from current explicit/approved context only; exclude pending/rejected/stale. Require supported reason or “No clear reason to reconnect yet”; accept user context. Validate claim source IDs; reject unsupported outputs. Human review essential; semantics cannot be guaranteed.

### P0: safety/persistence — 2–3 hours

`ai.functions.ts`, new `ai-policy.server.ts`/tests: server default-deny anonymous paid calls; enabled AI requires verified existing Cloud authentication, input/output caps/safe errors. No new account flow/provider in base scope; manual/fixed flows work. Public live AI deferred pending sign-in/budget approval.

`store.ts`, `src/routes/onboarding.tsx`, `events.new.tsx`, `profile.tsx`: failed-save retry, no false success/navigation. `src/routes/privacy.tsx`: disclose person history/tracking; real contact only when supplied. Recommend separately approved tracking disablement.

### P1: lifecycle/story — 3–4 hours

New `relationship-follow-up.ts`/tests, `relationship-follow-up.tsx`; store/person views: user-set due date/snooze/cancel/draft-ready, user-recorded sent/replied and separately recorded commitment completion/timestamps. Copy never sets outcomes. Reminders appear on app open only.

`src/routes/index.tsx`, `demo-story.tsx`, `demo.ts`, `src/routes/demo.after.tsx`, `demo.follow-up.tsx`, `demo.end.tsx`: relationship-first positioning; fixed second encounter/rejected inference/approved reason. Retain Before/During/four tabs/sample labels; affected metadata updated. Root AGENTS.md/roadmap.md record architecture/tasks during implementation.

### QA buffer — 4–6 hours

**Total 20–28 hours**, target 24 by cutting P1 first. Automatic organisation runs once after persisted capture only with consent/auth/budget; otherwise manual/fixed samples, labelled honestly.

Exclude LinkedIn/email/messaging/discovery/CRM pipeline/new infrastructure/paid purchases/sync/autonomous reminders/full legal certification.

## 8. Acceptance tests

New relationship-memory.test.ts, relationship-follow-up.test.ts, src/test/relationship-history.test.tsx; extend after-flow/capture/privacy/demo:

- Interest ≠ promise; “article tomorrow” cannot support unrelated project commitment with same evidence.
- Reject inference/reload: excluded from drafts; approvals/edits preserve history.
- “Met Sam. Nice chat.”: unknown role/no invented reason; negation/reported speech/injection/incomplete notes.
- Repeated linked encounters one timeline; same-name different people separate; idempotent migration.
- Source edit during/after AI: original retained, no stale confirmation, dependencies flagged.
- Draft excludes pending/rejected/stale; Copy/save ≠ sent/replied/completed; explicit outcomes only.
- Due/snooze/cancel persist; closed app promises no notification; reopen checks dates without AI.
- Offline/bad JSON/missing key/database/402/403/429/5xx retain notes/manual paths; anonymous direct calls zero paid generation.
- Full/blocked storage: no false success, retry. Confirm person deletion removes linked data; event deletion invalidates derived memory but preserves unrelated encounters; reset clears real history, not demo.
- Reload persists; different device empty/local-only disclosure; demo restart/exit preserves real records/zero AI.
- Full regressions ≤2 workers; browser capture/repeat/approve/reject/draft/outcome/reload/delete at 375/390/430px + desktop; focus/44px/overflow/errors. Published parity/access separately; live smoke test requires spend approval.

Approval assumptions: local-only MVP/safe anonymous sample/no new spend. Deadline/operator/privacy contact remain user-supplied. No implementation started.
