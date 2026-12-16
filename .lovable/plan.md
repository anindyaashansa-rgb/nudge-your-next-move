# Nudge: fellowship audit and approval plan

## Recommendation / evidence

Build **person-centred, browser-local relationship memory** on the existing app, not a synced CRM. Preserve event support; make capture → organisation → meaningful reconnection → history the main story.

Assume **three focused working days / 24 hours**; no deadline was supplied. Below 12 hours, limit delivery to safe memory approval, a person timeline and a fictional demonstration; defer reminders and automatic organisation.

Read-only inspection covered source, routes, models, prompts, tests, secrets’ names, billing, publish settings and existing security results. No code, database, configuration, settings, deployment or paid AI calls changed; only this review document was written. Tests were read, not rerun. Diagnostic logs were unavailable; localhost returned HTTP 200, not journey verification. Database queries failed twice: live schema, grants, pause rows and service health remain unverified.

## 1. Architecture and current journeys

React 19, TanStack Start/Router, Tailwind 4; package declares Vite 8.1.5. `src/router.tsx` owns routing/query context; `__root.tsx` owns shell/fonts/errors. Product state is `useSyncExternalStore` in `store.ts`, not database-backed queries.

| Routes | Current journey / main components |
|---|---|
| `/` | Welcome without profile; otherwise `EventsList` |
| `/onboarding` | Five question stages and final review; `?edit=true` prefills profile |
| `/events/new` | Paste/manual entry → AI extraction → editable Quick check → intention → fallback prep + asynchronous tailoring |
| `/prep`, `/prep/$id` | Explicit event selection; quick/deeper prep, aim/introduction edits, copy/save |
| `/room`, `/room/$id` | Situation → contextual nudge → smaller/alternative/feedback/break/safety; `ConversationCaptureScreen` |
| `/conversations` | Event-grouped captures; explicit `?event=` filter |
| `/conversations/$id` | File `conversations_.$id.tsx`; note edit/delete; `ConversationAfter`: review → edit → Looks right → choice → editable draft → explicit Done |
| `/profile`, `/privacy` | Context/settings/reset; data-flow notice |
| `/demo/*` | Guarded Maya story: index, event, during, after, decision, follow-up, next-time, end; `demo-story.tsx` |

Shared helpers: `content.ts`, `event-input.ts`, `event-timing.ts`, `room-content.ts`, `active-event.ts`, `prep-tailoring.ts`, `conversation-capture.ts`, `after-content.ts`, `demo.ts`. Nudge components live under `src/components/nudge/`. Demo reuses onboarding/prep/room/capture; After story is separate fixed presentation. Reflection is illustrative, not real history.

## 2. Preserve

Preserve resolved optional onboarding answers, any-city selection and profile editing; paste-first event review, explicit timing/selection/filter rules; nonblocking fallback prep and late-AI user-edit protection; calm coaching, deterministic smaller/safety steps; fast raw capture; editable confirmed review/drafts; Copy ≠ sent/done; persistence-confirmed deletion/reset; four navigation slots and top-right Profile; isolated, clearly labelled AI-free demo.

Existing helper/component tests cover these intentions, including after-flow, capture, privacy, demo and tailoring. Their presence is not a fresh passing result. Screenshot support exists server-side/in helpers but not current intake UI; pasted URLs are not fetched.

## 3. Models, persistence and reviewer implications

- `types.ts`: `Profile`; `NudgeEvent` owns `Prep` and optional `ConversationCapture[]`. Capture has ID/event ID/name/note/time/connection status, optional four-string confirmed review and follow-up status/draft. No person entity or relationship identity.
- `localStorage['nudge.v1']`: all real profile/events/prep/captures/reviews/drafts/active selection. `nudge.theme`: appearance.
- `sessionStorage['nudge.demo.v1']`: fictional state/progress; reload survives in that tab, closing the session loses progress. Pending review proposals and tailoring jobs are browser-memory-only.
- Server: AI requests. Repository migration/generated types describe `public.ai_gateway_state` only: global 402/403 pause status/message/time. Migration enables RLS and service-role access. No product-record database writes found; live inventory unavailable.
- Another browser/device/origin starts empty; preview and published origins do not share records. No sync, backup/export or cross-tab conflict handling. Browser access and same-origin scripts can read local records.

## 4. AI / costs / reliability

`src/lib/nudge/ai.functions.ts`: public POST `aiGenerate` with `intros` (no UI caller found), `parse`, `prep`, `nudge`, `review`, `followup`. Raw Lovable Gateway Responses fetch requests **`openai/gpt-6-astra`**, streaming, low reasoning, strict JSON schemas, `store:false`. Requested model/provider is known; actual routing/availability is unverified. Managed `LOVABLE_API_KEY` is configured; no separate OpenAI key needed or exposed to users.

Inputs: context ≤12,000 characters; optional parse-only image ≤7.1 million characters. Prompts require calm/simple language, untrusted-input handling, no manipulation/enrichment. Extraction uses supplied source; prep uses profile + confirmed event + up to 4,000 source characters; room uses situation/profile/event/baseline/context; review uses note/name/confirmed event; follow-up adds confirmed review.

Validation: extraction Zod/source evidence; room Zod/effort checks; review required fields and quoted promise/mention checks; draft length/narrow promise regex. Prep lacks complete runtime output validation. Draft claims have no comprehensive source validation.

Failures preserve inputs: manual extraction, fallback prep/nudge, retry/manual draft. Database pause lookup failure blocks all AI; 402/403 persists a global pause with no expiry/recovery path found. 429/5xx allows manual retry. Prep’s 20-second race does not cancel the server request. Stream is collected, not shown incrementally. No output-token cap, user quota or required-auth middleware found; token attachment/CSRF in `start.ts` does not authorise callers.

**Billing:** 4.00 workspace credits currently spendable for AI, shared with other eligible usage—not reserved for Nudge. Gateway log query returned no requests in its reported window, not proof of historically free calls. Requests spend credits at model/provider pricing; exact token price/per-call cost was not verified. Hosting also has usage dependencies. No purchases or spend assumed; fixed demo uses no live AI.

## 5. Gaps against hybrid relationship memory

1. Events-first home and Before/During/After story underplay lasting relationships.
2. Captured names do not link repeated encounters; no per-person history/disambiguation/dashboard.
3. Four review strings are approved together; no persisted item-level explicit/inferred/unknown provenance or approve/edit/reject history. Exact quote presence does not prove an interpretation.
4. `editConversation` replaces notes; no immutable original/revisions. Confirmed review/draft survives source edits. Review edits overwrite the previous confirmed object.
5. Commitment validator can accept an unrelated promise if evidence contains a genuine first-person promise. Mention checks quote presence, not attribution; topics/next steps lack equivalent grounding. Draft regex misses many invented obligations and completion claims.
6. Draft context includes raw notes + review; rejected/stale context cannot be excluded. No explicit reason/no-reason decision. Done lacks outcome/time; reminders, replies and later interactions absent.

## 6. Privacy/security and submission blockers

- Public AI endpoint lacks authorisation/quota/cost gate: callers could spend credits or trigger a global pause. Hiding controls is insufficient.
- Publish settings: public, last published 18 October 2026; **visitor analytics and click tracking enabled**. Source audit does not establish published-version parity. Notice does not specifically explain those enabled trackers.
- Existing scans report no findings, but principal code/database/dependency scans are stale; no clean-security claim. Database outage prevents verification.
- Sensitive third-party notes and unencrypted local storage; raw error details can reach reporting; unbounded capture fields may exceed AI limits; profile/add-event/demo entry can silently tolerate persistence failures.
- Google Fonts receives browser requests. Operator/contact, legal basis, third-party notice duties, retention, AI training/routing/countries, processor agreements and transfers remain unresolved. Reset cannot delete service logs. **GDPR compliance is not established.** Prefer fictional public demonstration, not solicitation of sensitive real notes.

## 7. Prioritised implementation after approval

Paths below are relative to `src/`; helpers under `lib/nudge/`, components under `components/nudge/` unless stated.

### P0 — Memory foundation: 6–8 hours

- `types.ts`, `store.ts`; new `relationship-memory.ts` + tests: stable Person, capture `personId`, immutable original/revisions; memory item source capture/revision/quote, origin explicit/inference/user, pending/approved/rejected state, timestamps/supersession. Automatically organise only direct captured fields/verbatim factual excerpts; paraphrases, common ground, commitments and actions require approval. Unknown remains null. Quote presence alone never confirms interpretation.
- Idempotent local migration preserves IDs/records. Legacy captures remain separate people until deliberately linked; legacy confirmed reviews remain approved summaries, not explicit facts. Source edits mark dependent memory/drafts stale; reapproval required. Persist before reporting success; no name-based automatic merges or silent overwrites.
- `after-content.ts`, `conversation-after.tsx`; new `relationship-memory-review.tsx`: Captured facts / Suggestions to review / Unknown; item-level approve/edit/reject, preserving original notes and existing review access.

### P0 — People/history and grounded reconnect: 5–7 hours

- `routes/conversations.tsx`, new `relationship-list.tsx`, `routes/people.$id.tsx`: person-centred view in existing Conversations destination; latest encounter/pending review/due follow-up, dated source-linked timeline. Retain event-filtered notes; explicit same-person/new-person choice.
- `conversation-capture.tsx`, new `relationship-capture.tsx`, `store.ts`: retain fast room capture; person detail can add later interaction without a current event, optional event link. Reuse legacy captures rather than duplicating them.
- `after-content.ts`, `ai.functions.ts`, `conversation-after.tsx`: draft only from current explicit/approved context; exclude rejected/stale items. Require supported reconnect reason, otherwise “No clear reason to reconnect yet”; accept new user context rather than invent outreach. Structured claims reference allowed memory IDs; reject unsupported outputs conservatively. Human draft review remains essential; schema checks cannot guarantee semantics.

### P0 — Safety/persistence: 2–3 hours

- `ai.functions.ts`, new `ai-policy.server.ts` + tests: server-side default denial of anonymous paid calls; any enabled live AI requires verified existing Cloud authentication, bounded inputs/output and safe errors. No account setup/new provider in base deadline. Fixed sample/manual paths work without AI. Live public AI is deferred pending approved safe sign-in and budget.
- `store.ts`, `routes/onboarding.tsx`, `routes/events.new.tsx`, `routes/profile.tsx`: surface failed saves/retry; no false success/navigation.
- `routes/privacy.tsx`: disclose person history and tracking accurately; real contact only when supplied. Recommend disabling visitor/click tracking as a separately approved settings change, not an audit action.

### P1 — Lifecycle and submission story: 3–4 hours

- New `relationship-follow-up.ts` + tests / `relationship-follow-up.tsx`; `store.ts`, person list/detail: user-set due date, snooze/cancel, draft-ready, user-recorded sent/replied and separately recorded commitment completion with timestamps. Copy never sets outcomes. Due reminders appear on app open only—no background notifications.
- `routes/index.tsx`, `demo-story.tsx`, `demo.ts`, `routes/demo.after.tsx`, `demo.follow-up.tsx`, `demo.end.tsx`: relationship-first positioning; fixed fictional second encounter, rejected inference and approved reason. Keep Before/During accessible, four tabs, honest sample labels and affected route metadata.
- Root `AGENTS.md` / `roadmap.md`: record architecture/tasks during implementation.

### QA buffer: 4–6 hours

**Total 20–28 hours**, target 24 by cutting P1 before grounding/deletion/safety. If AI is enabled with consent/auth/budget, organise once after successful capture and persist proposals; without it, use manual entry/fixed demo honestly. Do not claim live automatic AI is delivered in anonymous demo mode.

Excluded: LinkedIn/email integration, messaging, discovery, CRM pipeline, new database infrastructure, purchased APIs, cross-device sync, autonomous reminders or complete legal certification.

## 8. Acceptance checklist

New `relationship-memory.test.ts`, `relationship-follow-up.test.ts`, `src/test/relationship-history.test.tsx`; extend after-flow/capture/privacy/demo tests:

- Lena’s interest ≠ promise; Adam’s “send article tomorrow” supports that article/deadline only, not a project promise using the same quote.
- Reject shared-interest inference → reload → remains rejected and absent from drafts. Approval/edit records history; no silent overwrite.
- “Met Sam. Nice chat.” → unknown role/employer, no invented reason. Test negation, reported speech, prompt injection and incomplete notes.
- Two linked Lena encounters → one timeline; different Lenas stay separate; repeat migration creates no duplicates.
- Edit source during/after AI → no stale confirmation; preserve original/revisions and flag dependent drafts/memory.
- Draft excludes pending/rejected/stale items; no invented sent/replied/completed claims. Copy/save ≠ outcome; explicit recording only.
- Due date/snooze/cancel persists; closed app promises no notifications; reopen calculates due items without AI.
- Offline/malformed JSON/missing key/database failure/402/403/429/5xx → retained notes and manual paths. Direct anonymous endpoint calls → zero paid generation.
- Storage full/blocked → no false save/reset success; retry works. Confirmed person deletion removes linked captures/memory/drafts/reminders. Event deletion removes/invalidates its derived memory but preserves unrelated interactions. Reset clears all real data, not demo definitions.
- Same-origin reload persists; new browser/device starts fresh with local-only wording. Demo edits/restart/exit preserve real storage and make zero AI calls.
- Full regression suite ≤2 workers; browser checks at 375/390/430px + desktop: capture → repeated encounter → approve/reject → draft → record outcome → reload/delete; focus/44px targets/overflow/errors. Verify published parity/access separately. Live AI smoke test requires explicit spend approval.

**Approval assumptions:** local-only MVP, safe anonymous sample, no new spend. Actual deadline and operator/privacy contact remain user-supplied. No implementation has started.
