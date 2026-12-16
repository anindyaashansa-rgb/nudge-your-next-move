# Nudge fellowship audit and implementation plan

## Recommendation and evidence

Reposition the existing app around **people, approved relationship memory, and meaningful reconnection**, keeping event support intact. Build a browser-local fellowship MVP, not a synced CRM.

**Deadline assumption:** three focused working days, about 24 implementation/QA hours. No actual deadline was supplied. Below 12 hours, deliver only safe memory states, one person timeline, and a deterministic demonstration; defer reminders and automatic organisation. Estimates are planning ranges, not delivery guarantees.

**Read-only audit:** inspected routes, store, models, AI handler, prompts, helpers, tests, privacy notice, dependencies, existing security results and publish settings. No app code, database, configuration or settings changed; this review document is the sole file written. No AI generation, purchase, deployment or new security scan ran. Existing tests were read, not rerun. Current diagnostic logs were unavailable; localhost responded HTTP 200, which is not journey verification. Database reads failed twice because the connection pooler was unavailable; live tables, grants, pause rows and service health remain unverified.

## 1. Current architecture and journeys

- React 19 + TanStack Start/Router, Vite (package declares 8.1.5), Tailwind 4, shared Nudge controls and semantic styles. `src/router.tsx` owns routing/query context; `src/routes/__root.tsx` owns page shell, fonts, error boundary and query provider. Product state uses `useSyncExternalStore`, not query-backed database reads.
- `/`: welcome without a profile, otherwise Events (`EventsList`). `/onboarding`: five question stages and final review; `?edit=true` prefills the current profile.
- `/events/new`: pasted text or manual entry → extraction → editable Quick check → intention → saved event and immediate fallback prep; optional AI tailoring continues without blocking navigation. Screenshot support exists in server/helpers but not the current intake UI; URLs are not fetched.
- `/prep`, `/prep/$id`: explicit active-event selection, quick/deeper preparation, editable aim/introduction, copy/save. `/room`, `/room/$id`: situation selection, contextual nudges, smaller steps, alternative approaches, feedback, breaks/safety and raw capture.
- `/conversations`: event-grouped notes, optional `?event=` filter. `/conversations/$id` (file `conversations_.$id.tsx`): original/current note, edit/delete, `ConversationAfter` review → edit → Looks right → follow-up decision → editable/copyable draft → explicit Mark as done.
- `/profile`: context editing, appearance, demo, privacy, confirmed reset. `/privacy`: implemented data flows and limitations.
- `/demo` and children `index`, `event`, `during`, `after`, `decision`, `follow-up`, `next-time`, `end`: guarded fictional Maya journey. Reuses onboarding/prep/room/capture, with separate fixed After story presentation in `demo-story.tsx`. Reflection is illustrative, not real relationship history.
- Main modules: `content.ts`, `event-input.ts`, `event-timing.ts`, `room-content.ts`, `active-event.ts`, `prep-tailoring.ts`, `conversation-capture.ts`, `after-content.ts`, `demo.ts`, `store.ts`; presentation under `src/components/nudge/`.

## 2. Preserve

Preserve optional onboarding answers, any-city selection, resolved context editing, paste-first event review, confirmed machine timing, explicit event selection and event filters. Preserve fallback prep, user-edit protection during late tailoring, low-pressure room coaching, deterministic smaller/safety steps, raw fast capture, confirmed deletion/reset and four navigation slots with Profile top-right.

Keep deliberate AI disclosure, editable review/drafts, successful-persistence-before-save feedback, Copy ≠ sent/done, and fictional demo isolation. Tests already cover these behaviours (`src/test/*`, `src/lib/nudge/*.test.ts`); their presence is evidence of intended coverage, not a fresh passing result.

## 3. Data and persistence

| Location | Current contents and consequence |
|---|---|
| `localStorage: nudge.v1` | `Profile`, `NudgeEvent[]`, `activeEventId`; events own prep and `ConversationCapture[]`. Captures own note/name/time/connection status, optional confirmed four-field review and follow-up status/draft. No person entity, owner ID or relationship history model. |
| `localStorage: nudge.theme` | Appearance preference. |
| `sessionStorage: nudge.demo.v1` | Separate fictional state and guided progress; reload survives in that tab, closing the session loses progress. |
| Browser memory | Pending review proposal and request tokens; tailoring registry. Pending review is lost on reload. |
| Server/database | AI requests; repository migration/generated types describe `public.ai_gateway_state` only, storing global 402/403 pause status/message/time. Migration enables RLS and grants service-role access. No product-record database writes found. Live database inventory could not be verified. |

A reviewer on another browser/device or origin starts fresh; the owner’s notes never appear automatically. Preview and published origins do not share browser records. No backup/sync/export or cross-tab conflict handling exists. Browser data is readable by someone using that browser and by scripts executing on that origin.

## 4. AI, cost and reliability

`src/lib/nudge/ai.functions.ts` exposes one POST `aiGenerate`: `intros` (no current UI caller found), `parse`, `prep`, `nudge`, `review`, `followup`. It uses the Lovable AI Gateway Responses endpoint, requested model **`openai/gpt-6-astra`**, streaming, low reasoning, strict JSON schemas and `store:false`. This identifies the requested provider/model, not verified downstream routing or availability.

- Input: enum kind, context ≤12,000 characters; optional image ≤7.1 million characters, parse only. Managed `LOVABLE_API_KEY` is configured; no separate OpenAI key is required for this integration. Secret values remain server-side.
- Prompts: calm/simple language, untrusted inputs, no manipulation or enrichment; extraction requires source evidence for timing/language/agenda; prep uses profile + confirmed event + up to 4,000 source characters; room uses situation/profile/event/baseline/context; review uses note/name/confirmed event; follow-up adds confirmed review.
- Validation: extraction Zod/evidence normalization; room Zod/effort checks; review required fields plus quoted commitment/mention evidence; draft has length and a narrow promise regex. Prep uses a generic parsed type, not complete runtime validation.
- Errors: original inputs retained; manual extraction, fallback prep/nudge, retry/manual draft. 402/403 writes a durable global pause across all kinds, with no expiry/recovery path found. Database pause lookup failure blocks AI even before reaching the model. 429/5xx can be retried manually. The 20-second prep race does not cancel the server request. Streaming is collected server-side; users receive status, not partial output. No output-token limit or app-side usage quota found.
- Billing read: **4.00 workspace credits currently spendable for AI**, shared with eligible other usage; not a reserved demo budget. Gateway usage query returned no calls in its reported window, not proof of historically free calls. Model usage spends credits at model/provider pricing; exact per-request price and token volume were not verified. Do not assume free AI or approve top-ups. Fixed demo actions make no AI calls, but app hosting has its own usage dependencies.

## 5. Exact product gaps

1. Events-first welcome/home and Before/During/After demo do not establish lasting relationships as the primary value.
2. A name on a capture is not an identity. Repeated encounters create disconnected records; no per-person timeline, explicit linking or same-name disambiguation.
3. Review confirms four strings as one unit. No explicit-fact/inference/unknown provenance, item-level approve/edit/reject, persisted pending proposals or rejected-item history. Exact quote evidence does not establish that the generated interpretation follows from it.
4. `editConversation` replaces the note; no immutable original or revision history. Existing confirmed review/draft remains after editing its source. Review edits replace the confirmed object without history.
5. Commitment validation can accept an unrelated commitment if its evidence contains a genuine first-person promise; mention validation checks quote presence, not attribution/meaning. Discussed/next-step fields lack equivalent grounding checks. Draft regex misses many invented obligations, completed-action claims and unsupported details.
6. Follow-up takes raw note plus confirmed review; rejected context cannot be excluded because rejection is not represented. No grounded reason/no-reason decision. `done` has no recorded outcome/time; reminders, due dates, replies and later interactions are absent.

## 6. Public-demo privacy/security risks

**Release blockers for unrestricted live AI:** handler has no required-auth middleware, per-user quota or server cost gate; `src/start.ts` has CSRF protection and token attachment, but neither authorises the caller. Public callers could spend workspace credits and trigger a global pause. Paid AI must be disabled server-side for anonymous requests or protected before submission; hiding a button is insufficient.

Publish settings show a **public site**, last published 18 October 2026, with **visitor analytics and click tracking enabled**. Inspected source is not proof that this published version matches it. Existing notice mentions technical reporting but does not specifically explain enabled visitor/click tracking. Existing scans have no findings, but principal code/database/dependency scans are stale; no clean-security claim is justified.

Other risks: sensitive third-party notes, unencrypted browser records, raw errors/exception details reaching reporting, unbounded capture fields exceeding the AI context limit, silent persistence failure for profile/add-event/demo entry, stale confirmed context, and AI/database outages. Google Fonts requests remain. Controller identity/contact, legal basis, third-party notice duties, retention, AI training/routing/countries, processor agreements and transfers remain unresolved. Reset cannot delete service logs. GDPR compliance is **not established**; fictional public demos are safer than soliciting real personal notes.

## 7. Prioritised implementation — only after approval

### P0: trustworthy memory foundation — 6–8 hours

- `types.ts`, `store.ts`; new `relationship-memory.ts` and tests: add stable `Person`, capture `personId`, immutable original note + revisions; memory items with source capture/revision/exact quote, origin (`explicit`/`inference`/`user`), decision (`pending`/`approved`/`rejected`), timestamps and supersession. Unknown is null/missing, never guessed. Direct captured fields/verbatim factual excerpts can be organised automatically; paraphrases, common ground, commitments and actions require item approval. Quoted evidence alone cannot confirm an interpretation.
- Idempotent local migration: retain event/capture IDs; separate person per legacy capture until user deliberately links them. Legacy confirmed reviews remain user-approved summaries, not automatically promoted explicit facts. Note edits flag dependent memory/drafts stale; keep history and require reapproval. Reject/save operations persist before success; reject never enters draft context. No silent overwrite/merge by name.
- `after-content.ts`, `conversation-after.tsx`: use a focused memory review component (new `relationship-memory-review.tsx`) showing Captured facts / Suggestions to review / Unknown; approve/edit/reject individual proposals. Preserve original note and existing confirmed review access.

### P0: people and meaningful reconnection — 5–7 hours

- `conversations.tsx`, new `components/nudge/relationship-list.tsx`, `routes/people.$id.tsx`: person-centred view inside the existing Conversations destination, with latest encounter, pending review and due follow-ups; retain event-filtered notes. Person detail shows dated event/source-linked interactions and confirmed/pending memory. Explicit “same person” selection or “new person”; never automatic contact discovery.
- `conversation-capture.tsx`, new `relationship-capture.tsx`: preserve fast in-room capture; add “Add interaction” from a person, linked to that person without requiring a current event. Keep legacy event-owned records; support later interactions with optional event context. No duplicate copies of original captures.
- `after-content.ts`, `ai.functions.ts`, `conversation-after.tsx`: build draft context only from explicit current evidence and approved current memory, excluding rejected/stale proposals. Require a supported reconnection reason; otherwise show “No clear reason to reconnect yet” and allow user-added context, not invented outreach. Structured draft claims reference permitted memory IDs; validate them and conservatively reject unsupported outputs. Semantic guarantees remain limited: editable drafts still require human review.

### P0: public safety and cost controls — 2–3 hours

- `ai.functions.ts`, new `ai-policy.server.ts` + tests: default-deny anonymous paid calls on the server; require verified existing Cloud authentication for any enabled live AI, bound inputs/outputs and avoid raw provider errors. Keep fixed sample/manual flows usable with AI unavailable. Do not add account setup to the base deadline; live public AI is deferred unless a safe signed-in flow and budget are separately approved.
- `store.ts`, `onboarding.tsx`, `events.new.tsx`, `profile.tsx`: fix demonstrated persistence failure paths, preserve drafts and surface retry; do not navigate on failed saves.
- `privacy.tsx`, `profile.tsx`: disclose new person/history storage and real contact only when supplied. Recommend disabling visitor/click tracking for the submission **as a separately approved settings change**; otherwise accurately disclose it. No new infrastructure or provider.

### P1: lifecycle and fellowship demonstration — 3–4 hours

- New `relationship-follow-up.ts`/tests and `relationship-follow-up.tsx`; `store.ts`, person detail/list: optional user-set date, snooze/cancel, draft-ready, user-recorded sent/replied and separately recorded commitment completion with timestamps. Copy never sets outcomes. Due reminders appear only when opening the app; no background notifications or promised delivery while closed.
- `index.tsx`, `demo-story.tsx`, `demo.ts`, `demo.after.tsx`, `demo.follow-up.tsx`, `demo.end.tsx`: update positioning and prioritise Capture → Organise → Reconnect → History. Add a fictional second interaction, one rejected inference and one approved reason. Keep sample outputs clearly labelled, fixed and AI-free; preserve existing Before/During access. Maintain four tabs; no fifth dashboard. Update affected page metadata.
- `AGENTS.md`, `roadmap.md`: record architecture and scoped tasks during implementation, not this audit.

### QA/release buffer — 4–6 hours

Total **20–28 hours**; target 24 by cutting P1 before cutting grounding, deletion or safety. No automatic messaging, LinkedIn/email integration, discovery, CRM pipeline, new database infrastructure, paid API purchase, cloud sync or autonomous reminders. Cross-device history and a complete legal compliance programme are not reliable short-deadline promises.

## 8. Acceptance checklist

Add focused tests next to current tests (`relationship-memory.test.ts`, `relationship-follow-up.test.ts`, `src/test/relationship-history.test.tsx`; extend after-flow/capture/privacy/demo suites):

- “She’d like to see my project” is interest, not a promise. “I said I’d send the article tomorrow” supports that article/deadline only; reject a generated project promise with the same quote.
- Reject “shared fintech interest”; it stays rejected across reload and never appears in memory/drafts. Approval/edit creates a dated user-approved item without erasing prior versions.
- “Met Sam. Nice chat.” produces unknown employer/role and no fabricated reason. Negated promises, reported speech, ambiguous names, sensitive notes and prompt injection do not become facts.
- Two encounters deliberately linked to Lena form one timeline; two different Lenas remain separate. Migration repeated twice does not duplicate or merge captures.
- Edit note during/after AI: late output cannot confirm old facts; original/revisions remain; dependent approved items and drafts become stale, not silently rewritten.
- Draft uses permitted sources only; no invented commitment, completed action, reply or send claim. Copy/save never records sent/completed. Only explicit outcome entry does.
- Due date, snooze and cancellation persist; closed app sends no notification; reopening recomputes due items without AI.
- Offline, malformed JSON, missing key, database failure, 402/403/429/5xx and refused AI retain notes; manual paths work; anonymous direct requests generate zero paid calls.
- Storage full/blocked: capture/profile/event/approval/reset shows failure without false success; retry succeeds. Delete person removes linked captures/memory/drafts/reminders after confirmation; event deletion invalidates/removes its derived memory without deleting unrelated interactions. Reset clears all real relationship data, not demo definitions.
- Same-origin reload persists; new browser/device starts empty with clear local-only wording. Demo entry/edit/restart/exit leaves real storage unchanged; full fixed journey makes zero AI calls.
- Run full regression suite with ≤2 workers, then real-state browser journeys at 375/390/430px and desktop: capture → link repeated encounter → approve/reject → draft → record outcome → reload/delete. Check focus, 44px targets, overflow and no errors. Verify published version/access separately; live AI smoke test only with explicit spend approval.

**Approval basis:** browser-local MVP, default safe anonymous demonstration, no new spend. Confirm the actual submission deadline and supply operator/privacy contact before making legal-readiness claims. No implementation has started.
