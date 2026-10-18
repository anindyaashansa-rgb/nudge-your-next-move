<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Shared Nudge content helpers own professional situation, unknown context, city resolution and primary-goal validation so onboarding and prompts agree and store resolved answers.
- Store onboarding difficulties in optional `Profile.challenges` as resolved self-reported answers or null on skip, preserving legacy `feeling` for existing profiles; shared content helpers enforce selection and replacement rules without deriving personality traits.
- Keep event extraction normalization, source separation, explicit agenda evidence, topic limits, edit overrides, and confirmation in shared event-input helpers; raw date wording uses dateText rather than the parsed date field to preserve existing event-list compatibility.
- Keep event intake source, quick review, and editing in one route, and navigate from confirmed values directly to preparation with a deterministic fallback; this preserves source and user corrections without extra confirmation screens.
- Event extraction uses the existing server-function boundary with streamed structured Responses input; images remain request-scoped, and durable AI pause state is server-only to stop blocked calls across reloads.
- Demo fixtures live in a client-safe shared module and use tab-scoped session storage through the existing Nudge store, never the real-user storage key or authenticated records; this preserves real data across demo entry, interaction, reload, and exit.
- Guided demo reuses real onboarding, prep, room and capture with fixed outputs and session-owned progress; no AI or real-state mutations.
- Demo story routes share a guarded layout; event-owned reviews, drafts and reflections never send messages. Reload preserves edits; restart restores canonical defaults.
- Keep room situations, contextual visibility, deterministic difficulty ladders, safety/break routing, feedback destinations, response validation, and context priority in shared room-content helpers; shared rules keep real and isolated demo flows consistent. Check original and added context before AI, never call AI for smaller steps, and preserve baseline actions for common initial nudges so effort cannot increase during personalization.
- Returning to in-room situation selection resets custom text, contextual visibility, open fields, and the effort ladder together so a previous moment cannot leak into a new nudge.
- Keep custom-situation concrete fallbacks and vague-output rejection in the shared room helpers; unknown custom context uses a single inline clarification instead of displaying an abstract fallback.
- Store raw conversation captures on their existing event through the Nudge store, requiring successful persistence before confirming a save; optional event arrays preserve legacy profiles and demo storage isolation without AI or contact enrichment.
- Keep the capture screen in a dedicated presentation component within the room route; this preserves coaching logic and returns directly to fresh situation selection.
- Conversations routes read existing event-owned captures directly; edit/delete actions persist the same IDs through the Nudge store, so capture needs no second save and demo isolation remains intact.
- Shared BottomNav and ProfileLink controls own product navigation; primary screen headers mount ProfileLink and room mounts BottomNav explicitly to preserve its existing coaching presentation.
- Keep timing parsing and conservative legacy migration in shared event-timing helpers; event grouping and actions read only confirmed machine timing, while dateText remains display wording.
- Version timing resolution on persisted events so deliberately unknown or rejected timing is never reinterpreted as legacy display text on reload.
- Shared Prep and Nudge entry routes resolve only a valid active event, and deliberate event-route entry persists selection; navigation never infers selection from storage order.
- Events owns its details/edit/delete dialogs; edits preserve event identity and captures, and the Conversations event query only scopes existing event-owned notes without changing its presentation.
- Track prep tailoring in a browser-safe transient job registry with per-request tokens and field overrides; merge against current persisted prep so late AI never replaces user edits or leaks across demo entry/exit.

- Profile editing uses an explicit onboarding edit search flag to prefill current resolved answers and save back to Profile; fresh setup and guided demo keep their existing entry and completion behavior.
- Shared after-content helpers own review evidence validation, prompts and status labels; use the existing AI boundary and same event-owned captures with source-note and demo checks to prevent stale confirmation writes.
- Keep the MVP privacy notice in its own content route linked from Profile; describe implemented data flows rather than unsupported legal assurances.
- Real-data reset belongs to the Nudge store and requires successful browser persistence before clearing live state or transient tailoring jobs; this prevents false deletion success and leaves demo definitions intact.
