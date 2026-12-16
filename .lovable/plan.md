# Nudge fellowship audit and implementation plan

## Recommendation and evidence

Build person-centred, **browser-local hybrid relationship memory** on the existing app, not a synced CRM. Preserve event support; foreground Capture → Organise → Reconnect → History.

Assumption: **three focused working days / approximately 24 hours**; actual deadline unknown. Below 12 hours, limit delivery to approval states, one person timeline and a fictional demonstration; defer reminders/automatic organisation.

Source, routes, models, prompts, tests, secret names, billing, publish settings and existing security results were inspected. No app/database/configuration/settings changes or paid AI calls occurred; only this plan was written. Tests were read, not rerun. Diagnostic logs unavailable; localhost HTTP 200 is not journey verification. Database reads failed twice: live schema/grants/pause rows/service health remain unverified.

## 1. Architecture, routes and journeys

React 19, TanStack Start/Router, Tailwind 4; package declares Vite 8.1.5. `src/router.tsx` owns routing/query context; `src/routes/__root.tsx` owns shell/fonts/errors. Product state uses `useSyncExternalStore`, not database-backed queries.

| Routes | Existing experience |
|---|---|
| `/` | Welcome without profile, otherwise `EventsList` |
| `/onboarding` | Five question stages/final review; `?edit=true` prefills profile |
| `/events/new` | Paste/manual → AI extraction → editable Quick check → intention → fallback prep/asynchronous tailoring |
| `/prep`, `/prep/$id` | Explicit event selection; quick/deeper prep, aim/introduction edits, copy/save |
| `/room`, `/room/$id` | Situations, contextual coaching, smaller/alternative/feedback/break/safety; `ConversationCaptureScreen` |
| `/conversations` | Event-grouped notes; explicit `?event=` filter |
| `/conversations/$id` | `conversations_.$id.tsx`; edit/delete; `ConversationAfter`: review/edit/Looks right → follow-up choice → editable draft → Done |
| `/profile`, `/privacy` | Context/settings/reset; data-flow notice |
| `/demo/*` | Guarded Maya index/event/during/after/decision/follow-up/next-time/end story |

Core helpers in `src/lib/nudge/`: `content`, `event-input`, `event-timing`, `room-content`, `active-event`, `prep-tailoring`, `conversation-capture`, `after-content`, `demo`, `store`. Presentation is under `src/components/nudge/`. Demo reuses onboarding/prep/room/capture; After uses separate fixed `demo-story.tsx`. Reflection is illustrative, not real relationship history. Screenshot support exists server-side/helpers, not current intake UI; URLs are not fetched.

## 2. Preserve

Preserve resolved optional onboarding/any-city/profile editing, paste-first event review, confirmed timing/explicit event selection/filters, fallback prep and late-AI edit protection, calm coaching/deterministic smaller/safety steps, fast raw capture, editable confirmed review/drafts, Copy ≠ sent/done, persistence-confirmed deletion/reset, four tabs/top-right Profile and isolated labelled AI-free demo. Existing helper/component tests cover these intentions; presence is not a fresh pass.

## 3. Data and reviewer implications

`types.ts`: Profile; NudgeEvent owns Prep and optional ConversationCapture arrays. Capture owns ID/event ID/name/note/time/connection status, optional four-string confirmed review and follow-up status/draft. **No person entity.**

- `localStorage: nudge.v1`: all real profile/events/prep/captures/reviews/drafts/active selection; `nudge.theme`: appearance.
- `sessionStorage: nudge.demo.v1`: fictional state/progress; tab reload survives, session closure loses progress. Pending review/tailoring jobs are browser-memory-only.
- Server: AI requests. Repository migration/generated types describe `public.ai_gateway_state`: global 402/403 pause status/message/time, RLS enabled and service-role access. No product-record database writes found; live inventory unavailable.
- Different browser/device/origin starts empty; preview/published do not share records. No sync/backup/export/cross-tab conflict handling. Browser users and same-origin scripts can read local records.

## 4. AI, cost and reliability

`ai.functions.ts`: public POST `aiGenerate`, kinds intros (no UI caller found), parse/prep/nudge/review/followup. Raw Lovable Gateway Responses fetch requests **openai/gpt-6-astra**, streaming, low reasoning, strict JSON schemas, `store:false`. Requested model/provider known; downstream routing/availability unverified. Managed LOVABLE_API_KEY configured; no separate provider key needed.

Inputs: context ≤12,000 characters; optional parse-only image ≤7.1 million characters. Prompts require calm/simple language, untrusted inputs, no manipulation/enrichment. Extraction uses supplied source; prep profile/confirmed event/up to 4,000 source characters; room situation/profile/event/baseline/context; review note/name/confirmed event; draft adds confirmed review.

Validation: extraction Zod/source evidence; room Zod/effort checks; review required strings/quoted promise and mention evidence; draft length/narrow promise regex. Prep lacks complete runtime output validation. Draft claims lack comprehensive grounding checks.

Errors retain inputs, with manual extraction/fallback prep/nudge/retry/manual drafting. Database lookup failure blocks all AI. 402/403 persists global pause without found expiry/recovery; 429/5xx allows manual retry. Prep’s 20-second race does not cancel server work. Stream is collected, not shown incrementally. No output-token cap, user quota or required-auth middleware found; token attachment/CSRF in `start.ts` does not authorise callers.

**Billing:** 4.00 workspace credits currently spendable for AI, shared—not reserved. Gateway logs returned no requests in their reported window, not proof of historically free calls. Model requests spend credits at provider/model pricing; exact token/per-call cost unverified. Hosting also has usage dependencies. No purchases assumed; fixed demo uses no live AI.

## 5. Exact gaps

- Events-first home/story underplays lasting relationships; no contact-centred overview, identity linking or repeated-person timeline.
- Four review strings approved together; no persisted explicit/inferred/unknown provenance, item decisions or rejection history. Quote presence does not prove an interpretation.
- `editConversation` replaces note; no immutable original/revisions. Confirmed review/draft survives source edit; review edits overwrite prior confirmation.
- Commitment validator can accept unrelated promise text with genuine promise evidence. Mention checks quote presence, not attribution; topics/next steps lack equivalent checks. Draft regex misses many obligations/completion claims.
- Raw notes/review feed drafts; rejected/stale context cannot be excluded. No supported-reason/no-reason decision; Done lacks outcome/time; reminders/replies/later interactions absent.

## 6. Public-demo risks

**Block unrestricted live AI:** public handler lacks authorisation/quota/cost gate; callers could spend credits or trigger global pause. Hiding controls is insufficient.

Publish settings: public, last published 18 October 2026; **visitor analytics/click tracking enabled**. Source audit does not establish published parity. Notice does not specifically explain enabled tracking. Principal code/database/dependency scans are stale despite no reported findings; no clean-security claim.

Other risks: sensitive third-party notes, unencrypted local storage, raw errors reaching reporting, unbounded capture fields exceeding AI limits, silent profile/add-event/demo-entry persistence failure, stale confirmed context and outages. Google Fonts receives requests. Operator/contact, legal basis/third-party notice duties, retention, AI training/routing/countries, processor agreements/transfers unresolved. Reset cannot delete service logs. **GDPR compliance is not established**; fictional public demo is safer than soliciting real sensitive notes.

## 7. Time-boxed implementation after approval

Helper paths below mean `src/lib/nudge/`; components mean `src/components/nudge/`.

### P0 — Trustworthy memory: 6–8 hours

- `types.ts`, `store.ts`; new `relationship-memory.ts`/tests: stable Person, capture personId, original note/revisions; items with source capture/revision/quote, explicit/inference/user origin, pending/approved/rejected decision, timestamps/supersession. Automatically organise direct fields/verbatim factual excerpts only; paraphrases/common ground/commitments/actions need approval. Unknown remains null; quote presence alone cannot confirm interpretation.
- Idempotent migration preserves IDs/records; legacy captures stay separate until deliberately linked. Legacy approved reviews remain summaries, not promoted explicit facts. Source edits mark dependent memory/drafts stale and require reapproval. Persist before success; no automatic name merge or silent overwrite.
- `after-content.ts`, `conversation-after.tsx`; new `relationship-memory-review.tsx`: Captured facts / Suggestions / Unknown, item approve/edit/reject, preserving original note/review access.

### P0 — People/history/reconnect: 5–7 hours

- `src/routes/conversations.tsx`, new `relationship-list.tsx`, `src/routes/people.$id.tsx`: person overview in existing Conversations destination, latest encounter/pending review/due follow-up; dated source-linked timeline. Preserve event-filtered notes; explicit same-person/new-person choice.
- `conversation-capture.tsx`, new `relationship-capture.tsx`, `store.ts`: retain quick room capture; person detail adds later interaction without current event, optional event link. Reuse existing captures, not duplicate them.
- `after-content.ts`, `ai.functions.ts`, `conversation-after.tsx`: draft only from current explicit/approved context, excluding pending/rejected/stale items. Require supported reconnect reason; otherwise “No clear reason to reconnect yet”, accepting new user context. Structured claims reference allowed memory IDs; conservatively reject unsupported output. Human review remains essential; schemas cannot guarantee semantics.

### P0 — Safety/persistence: 2–3 hours

- `ai.functions.ts`, new `ai-policy.server.ts`/tests: server default-deny anonymous paid calls; enabled AI requires verified existing Cloud authentication, input/output caps/safe errors. No account setup/new provider in base deadline. Fixed sample/manual paths work without AI. Live public AI deferred until safe sign-in/budget approval.
- `store.ts`, `src/routes/onboarding.tsx`, `events.new.tsx`, `profile.tsx`: failed-save retry, no false success/navigation.
- `src/routes/privacy.tsx`: disclose person history/tracking; real contact only when supplied. Recommend disabling visitor/click tracking as a separately approved settings change.

### P1 — Lifecycle/story: 3–4 hours

- New `relationship-follow-up.ts`/tests and `relationship-follow-up.tsx`; `store.ts`, person list/detail: user-set due date, snooze/cancel, draft-ready, user-recorded sent/replied and separately recorded commitment completion with timestamps. Copy never sets outcomes. Reminders appear on app open only, not background delivery.
- `src/routes/index.tsx`, `demo-story.tsx`, `demo.ts`, `src/routes/demo.after.tsx`, `demo.follow-up.tsx`, `demo.end.tsx`: relationship-first positioning; fixed second encounter/rejected inference/approved reason. Keep Before/During, four tabs, honest sample labels and update affected metadata.
- Root `AGENTS.md`/`roadmap.md`: record architecture/tasks during implementation.

### QA buffer: 4–6 hours

**Total 20–28 hours**, target 24 by cutting P1 before safety/grounding/deletion. With approved consent/auth/budget, organise once after successful capture and persist proposals; without it use manual/fixed samples honestly, not claim live automatic AI.

Excluded: LinkedIn/email integration, messaging/discovery, complex CRM, new infrastructure/database, paid purchases, cloud sync/autonomous reminders/full legal certification.

## 8. Acceptance checklist

New `relationship-memory.test.ts`, `relationship-follow-up.test.ts`, `src/test/relationship-history.test.tsx`; extend after-flow/capture/privacy/demo tests:

- Lena’s interest ≠ promise; Adam’s “send article tomorrow” supports that article/deadline only, not unrelated project commitment with same evidence.
- Rejected shared-interest inference persists across reload, absent from drafts; approval/edit preserves history.
- “Met Sam. Nice chat.” → unknown role/employer, no invented reason; test negation/reported speech/prompt injection/incomplete notes.
- Repeated linked Lena encounters → one timeline; different Lenas separate; repeated migration no duplicates.
- Source edit during/after AI → no stale confirmation; original/revisions retained, dependent memory/drafts flagged.
- Draft excludes pending/rejected/stale context; no invented sent/replied/completed claims; Copy/save ≠ outcome.
- Dates/snooze/cancel persist; closed app promises no notifications; reopen calculates due items without AI.
- Offline/malformed JSON/missing key/database failure/402/403/429/5xx retain notes/manual paths; direct anonymous requests generate zero paid calls.
- Blocked/full storage → no false save/reset success, retry works. Confirmed person deletion removes linked captures/memory/drafts/reminders; event deletion removes/invalidates its derived memory but preserves unrelated interactions. Reset clears real relationship data, not demo definitions.
- Same-origin reload persists; new browser/device starts fresh with local-only wording; demo edits/restart/exit preserve real storage, zero AI.
- Full regressions ≤2 workers; browser checks 375/390/430px + desktop: capture → repeated encounter → approve/reject → draft → record outcome → reload/delete; focus/44px targets/overflow/errors. Verify published parity/access separately; live AI smoke test only with spend approval.

**Approval assumptions:** local-only MVP, safe anonymous sample, no new spend. Deadline and operator/privacy contact remain user-supplied. No implementation started.
