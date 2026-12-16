# Nudge fellowship audit and approval plan

## Recommendation / evidence

Build **person-centred, browser-local hybrid relationship memory** on the existing app, not a synced CRM. Preserve event support; foreground Capture → Organise → Reconnect → History.

Assume three focused working days (24 hours); actual deadline unknown. Below 12 hours, deliver approval states, a person timeline and fictional demonstration only. No code/database/configuration/settings changes or paid AI calls occurred; this plan is the sole file written. Source, tests, billing, secret names, publish settings and existing scans were inspected. Tests were not rerun. Diagnostic logs unavailable; localhost HTTP 200 is not journey verification. Database reads failed twice: live schema/grants/pause rows/health remain unverified.

## 1. Architecture and journeys

React 19, TanStack Start/Router, Tailwind 4; package declares Vite 8.1.5. `src/router.tsx` owns routing/query context; `src/routes/__root.tsx` owns shell/fonts/errors. Product state uses `useSyncExternalStore` in `src/lib/nudge/store.ts`, not database-backed queries.

- `/`: Welcome or Events (`EventsList`). `/onboarding`: five question stages/final review; edit flag prefills profile.
- `/events/new`: paste/manual → AI extraction → editable Quick check → intention → fallback prep/asynchronous tailoring. Screenshots supported server-side/helpers, not current UI; URLs not fetched.
- `/prep`, `/prep/$id`: selected-event quick/deeper prep, aim/introduction edits, copy/save.
- `/room`, `/room/$id`: situations, contextual coaching, smaller/alternative/feedback/break/safety and `ConversationCaptureScreen`.
- `/conversations`: event-grouped notes/event filter. `/conversations/$id` (`conversations_.$id.tsx`): edit/delete; `ConversationAfter` review/edit/confirmation → follow-up choice → draft → explicit Done.
- `/profile`, `/privacy`: context/settings/reset and data-flow notice.
- `/demo/*`: guarded index/event/during/after/decision/follow-up/next-time/end Maya story; reuses onboarding/prep/room/capture. `demo-story.tsx` After is separate fixed presentation; reflection illustrative only.

Main helpers under `src/lib/nudge/`: content, event-input, event-timing, room-content, active-event, prep-tailoring, conversation-capture, after-content, demo, store. Presentation under `src/components/nudge/`.

## 2. Preserve

Preserve optional resolved onboarding/any-city/profile edits, paste-first event review, confirmed timing/explicit selection/filters, fallback prep/late-AI edit protection, calm coaching/deterministic smaller/safety steps, fast raw capture, editable confirmed review/drafts, Copy ≠ sent/done, persistence-confirmed deletion/reset, four tabs/top-right Profile and isolated labelled AI-free demo. Existing helper/component tests cover these intentions, not a freshly verified pass.

## 3. Models / persistence

`types.ts`: Profile; NudgeEvent owns Prep and ConversationCapture arrays. Capture owns ID/event ID/name/note/time/connection status, optional four-string confirmed review and follow-up status/draft. **No person entity.**

`localStorage: nudge.v1` holds all real product records/active selection; `nudge.theme` appearance. `sessionStorage: nudge.demo.v1` holds fictional progress; tab reload survives, session closure loses it. Pending review/tailoring jobs are memory-only.

Server handles AI. Repository migration/generated types describe `public.ai_gateway_state` only: global 402/403 pause status/message/time, RLS enabled, service-role access. No product-record database writes found; live inventory unavailable.

Another browser/device/origin starts empty; preview/published do not share records. No sync/backup/export/cross-tab conflict handling. Browser users and same-origin scripts can read local records.

## 4. AI / costs / reliability

`ai.functions.ts`: public POST aiGenerate; intros (no UI caller found), parse/prep/nudge/review/followup. Raw Lovable Gateway Responses fetch requests **openai/gpt-6-astra**, streaming, low reasoning, strict JSON schemas, store:false. Requested provider/model known; downstream routing/availability unverified. Managed LOVABLE_API_KEY configured; no separate provider key needed.

Context limit 12,000 characters; parse-only image limit 7.1 million characters. Prompts require calm/simple language, untrusted inputs, no manipulation/enrichment. Extraction uses source; prep profile/confirmed event/4,000 source characters; room situation/profile/event/baseline/context; review note/name/confirmed event; draft adds confirmed review.

Validation: extraction Zod/evidence, room Zod/effort checks, review required strings/quoted promise and mention evidence, draft length/narrow promise regex. Prep lacks complete runtime output validation; draft claims lack comprehensive grounding.

Failures retain inputs/manual extraction/fallback prep/nudge/retry/manual draft. Database lookup failure blocks all AI. 402/403 creates global durable pause without found expiry/recovery; 429/5xx manual retry. Prep’s 20-second race does not cancel server work. Stream is collected, not shown incrementally. No output-token cap/user quota/required-auth middleware found; token attachment/CSRF in start.ts is not authorisation.

**Billing:** 4.00 workspace credits currently spendable for AI, shared, not reserved. Gateway logs returned no requests in their reported window—not proof of free historical calls. Requests spend credits at model/provider pricing; exact token/per-call cost unverified. Hosting has usage dependencies. Fixed demo makes no live AI calls; no purchases assumed.

## 5. Exact gaps

Events-first home/story; no person overview/identity/repeated-interaction timeline. Four review strings approved together; no persisted explicit/inferred/unknown provenance or individual rejection history. Quote presence does not prove an interpretation.

editConversation replaces notes; no original/revisions. Confirmed review/draft survives source edits; review edits overwrite prior confirmation. Commitment validator can accept unrelated promise text with genuine promise evidence; mention checks quote presence, not attribution. Topics/next steps lack equivalent checks; draft regex misses obligations/completion claims.

Drafts consume raw notes/review without rejected/stale exclusion or supported-reason/no-reason decision. Done lacks outcome/time; reminders/replies/later interactions absent.

## 6. Privacy/security blockers

Public AI lacks authorisation/quota/cost gate: callers could spend credits/trigger global pause. Hiding controls is insufficient.

Publish settings: public, last published 18 October 2026; **visitor analytics/click tracking enabled**. Source audit does not establish published parity; notice does not specifically explain those trackers. Principal scans are stale despite no reported findings; no clean-security claim.

Risks: sensitive third-party notes, unencrypted local records, raw errors reaching reporting, unbounded capture fields exceeding AI limits, silent profile/add-event/demo-entry persistence failure, stale context/outages. Google Fonts receives requests. Operator/contact, legal basis/third-party notice duties, retention, AI training/routing/countries, processor agreements/transfers unresolved. Reset cannot delete service logs. **GDPR compliance not established**; use fictional public demonstration rather than solicit sensitive notes.

## 7. Implementation after approval

Helper paths mean `src/lib/nudge/`; components mean `src/components/nudge/`.

### P0: memory — 6–8 hours

`types.ts`, `store.ts`; new `relationship-memory.ts`/tests: Person, capture personId, original/revisions; items with source capture/revision/quote, explicit/inference/user origin, pending/approved/rejected decision, timestamps/supersession. Automatically organise direct fields/verbatim factual excerpts only; paraphrases/common ground/commitments/actions require approval. Unknown remains null. Quote presence cannot confirm interpretation.

Idempotent migration preserves IDs/records; legacy people remain separate until deliberately linked. Legacy approved reviews remain summaries, not explicit facts. Source edits flag dependent memory/drafts stale for reapproval. Persist before success; no automatic name merges/overwrites.

`after-content.ts`, `conversation-after.tsx`; new `relationship-memory-review.tsx`: facts/suggestions/unknown, item approve/edit/reject, original/review access retained.

### P0: people/history/reconnect — 5–7 hours

`src/routes/conversations.tsx`, new `relationship-list.tsx`, `src/routes/people.$id.tsx`: person overview in existing Conversations tab, latest encounter/pending review/due follow-up and dated source-linked timeline. Preserve event filter; explicit same/new-person selection.

`conversation-capture.tsx`, new `relationship-capture.tsx`, `store.ts`: retain quick capture; person detail adds later interaction without current event, optional event link; no duplicated captures.

`after-content.ts`, `ai.functions.ts`, `conversation-after.tsx`: draft from current explicit/approved context only; exclude pending/rejected/stale. Require supported reason or “No clear reason to reconnect yet”; accept user context. Structured claims reference allowed memory IDs, conservative rejection. Human review remains essential; schema cannot guarantee semantics.

### P0: safety/persistence — 2–3 hours

`ai.functions.ts`, new `ai-policy.server.ts`/tests: server default-deny anonymous paid calls; enabled AI requires verified existing Cloud authentication, input/output caps/safe errors. No account setup/new provider in base deadline. Manual/fixed flows work; live public AI deferred pending safe sign-in/budget approval.

`store.ts`, `src/routes/onboarding.tsx`, `events.new.tsx`, `profile.tsx`: failed-save retry, no false success/navigation. `src/routes/privacy.tsx`: disclose person history/tracking; real contact only when supplied. Recommend separately approved tracking disablement.

### P1: lifecycle/story — 3–4 hours

New `relationship-follow-up.ts`/tests, `relationship-follow-up.tsx`; store/person views: user-set due date/snooze/cancel/draft-ready, user-recorded sent/replied and separately recorded commitment completion/timestamps. Copy never sets outcomes. Reminders appear on app open only.

`src/routes/index.tsx`, `demo-story.tsx`, `demo.ts`, `src/routes/demo.after.tsx`, `demo.follow-up.tsx`, `demo.end.tsx`: relationship-first positioning; fixed second encounter/rejected inference/approved reason. Retain Before/During/four tabs/sample labels; affected metadata updated. Root AGENTS.md/roadmap.md record architecture/tasks during implementation.

### QA buffer — 4–6 hours

**Total 20–28 hours**, target 24 by cutting P1 first. With approved consent/auth/budget, organise once after successful capture and persist proposals. Otherwise manual/fixed samples honestly—not a claim of live automatic AI.

Exclude LinkedIn/email/messaging/discovery/CRM pipeline/new infrastructure/paid purchases/sync/autonomous reminders/full legal certification.

## 8. Acceptance tests

New relationship-memory.test.ts, relationship-follow-up.test.ts, src/test/relationship-history.test.tsx; extend after-flow/capture/privacy/demo suites:

- Interest ≠ promise; “send article tomorrow” supports that article/deadline, not unrelated project commitment with same evidence.
- Reject shared-interest inference → reload → still rejected/absent from drafts; approval/edit preserves history.
- “Met Sam. Nice chat.” → unknown role/employer/no invented reason; negation/reported speech/prompt injection/incomplete notes.
- Linked repeated encounters one timeline; different Lenas separate; repeated migration no duplicates.
- Source edit during/after AI: no stale confirmation, original/revisions retained, dependent items flagged.
- Draft excludes pending/rejected/stale; no invented sent/replied/completed claims; Copy/save ≠ outcome.
- Due/snooze/cancel persist; closed app promises no notifications; reopen checks dates without AI.
- Offline/malformed JSON/missing key/database failure/402/403/429/5xx retain notes/manual paths; anonymous direct requests zero paid generation.
- Full/blocked storage: no false save/reset; retry. Confirmed person deletion removes linked captures/memory/drafts/reminders; event deletion removes/invalidates derived memory, preserves unrelated interactions. Reset clears real history, not demo.
- Same-origin reload persists; new browser/device fresh/local-only disclosure. Demo edit/restart/exit preserves real storage/zero AI.
- Full regressions ≤2 workers; browser flow 375/390/430px + desktop: capture/repeat/approve/reject/draft/outcome/reload/delete; focus/44px targets/overflow/errors. Published parity/access separately; live smoke test requires spend approval.

Approval assumptions: local-only MVP/safe anonymous sample/no new spend. Actual deadline/operator/privacy contact remain user-supplied. No implementation started.
