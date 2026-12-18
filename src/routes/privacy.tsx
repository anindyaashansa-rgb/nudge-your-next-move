import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [
    { title: "Privacy & your data — Nudge" },
    { name: "description", content: "How Nudge uses your context, browser storage and AI, and how to edit, export or remove your data." },
    { property: "og:title", content: "Privacy & your data — Nudge" },
    { property: "og:description", content: "Understand Nudge’s MVP data storage, Hybrid AI Memory safeguards and your controls." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return <Shell>
    <Link to="/profile" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"><ArrowLeft aria-hidden="true" className="h-4 w-4" />Profile</Link>
    <h1 className="mt-4 font-display text-3xl">Privacy</h1>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Nudge uses only the context needed to help you prepare for events, remember the people you meet, and follow up thoughtfully over time.</p>
    <div className="mt-6 space-y-6 text-sm leading-relaxed">
      <section aria-labelledby="privacy-profile">
        <h2 id="privacy-profile" className="border-b border-border pb-2 text-base font-semibold">Profile context</h2>
        <p className="mt-2">Your professional situation, field or specialty, networking goal, challenges, city and how established your network is help personalise preparation and in-room suggestions.</p>
        <p className="mt-2 text-muted-foreground">Optional answers stay optional. Missing details stay unknown, not inferred.</p>
      </section>
      <section aria-labelledby="privacy-events">
        <h2 id="privacy-events" className="border-b border-border pb-2 text-base font-semibold">Event information</h2>
        <p className="mt-2">Event titles, dates and times, venues, language, agenda or topics, and any pasted source details or links support event-specific preparation and suggestions.</p>
      </section>
      <section aria-labelledby="privacy-notes">
        <h2 id="privacy-notes" className="border-b border-border pb-2 text-base font-semibold">People, notes & relationship memory</h2>
        <p className="mt-2">Names or nicknames, original rough notes (plus any revision history when you edit a note), interaction times, optional connection status, approved relationship memory, follow-up drafts, local reminder dates and recorded outcomes help you maintain professional relationships over time.</p>
        <p className="mt-2 text-muted-foreground">Notes may mention someone you met. Keep them brief and avoid sensitive, confidential or unnecessary personal details. If you use optional voice dictation, your browser’s built-in speech recognition turns your speech into text for your note; Nudge does not record or store audio files. Saving a rough note does not use AI, and two people are never merged automatically just because they share a name.</p>
      </section>
      <section aria-labelledby="privacy-ai">
        <h2 id="privacy-ai" className="border-b border-border pb-2 text-base font-semibold">AI use & human ownership</h2>
        <p className="mt-2">Nudge uses AI to extract event details, tailor preparation, interpret custom in-room situations, suggest relationship-memory items from your notes and help draft follow-ups.</p>
        <p className="mt-2">AI organises memory while you own the relationship: AI suggestions (interests, commitments or reasons to reconnect) stay marked as pending until you approve or edit them, rejected suggestions are excluded from follow-ups, and missing facts such as role or employer are never invented. Nothing is sent automatically, and copying a draft never records a message as sent.</p>
        <p className="mt-2">Confirming an event can start AI preparation. Conversation and memory AI runs only when you explicitly request it. The fictional demo uses fixed samples, not live AI.</p>
      </section>
      <section aria-labelledby="privacy-storage">
        <h2 id="privacy-storage" className="border-b border-border pb-2 text-base font-semibold">Data storage</h2>
        <p className="mt-2">Your profile, events, preparation, people, notes, relationship memory and reminders are currently stored locally in this browser for this MVP. They are not synced across devices. Anyone with access to this browser may be able to access them.</p>
        <p className="mt-2">Follow-up reminders are checked locally when you open Nudge (no background push or email tracking). When you request a live AI feature, the relevant context for that request may be sent through Nudge’s server to the AI service so the requested output can be generated. Resetting browser data does not delete any service-side request logs.</p>
        <p className="mt-2 text-muted-foreground">AI-service retention and processing locations have not yet been verified for this MVP. We do not claim that all data stays on your device.</p>
        <p className="mt-2">Fictional demo data is separate, stored for this browser tab, and recreated when you restart the demo. Your appearance preference is also saved in this browser.</p>
        <p className="mt-2 text-muted-foreground">Nudge currently loads fonts from Google Fonts, which receives a request from your browser. Hosting and error-reporting services may also process technical information; their retention has not yet been verified.</p>
      </section>
      <section aria-labelledby="privacy-controls">
        <h2 id="privacy-controls" className="border-b border-border pb-2 text-base font-semibold">Your controls</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>Edit your answers, export a local JSON backup, or restore from a backup file in Profile.</li>
          <li>Edit or delete an event from Events.</li>
          <li>Edit a rough note (preserving original note history), approve/edit/reject AI memory suggestions, or delete an interaction or person’s full history from People.</li>
          <li>Edit, save or copy a follow-up draft, and explicitly record outcomes only when they actually happen. Nudge never sends messages for you.</li>
          <li>Reset Nudge data in Profile to remove all local records from this browser. Deletions and reset ask for confirmation and cannot be undone.</li>
        </ul>
      </section>
      <footer className="border-t border-border pt-4">
        <h2 className="text-base font-semibold">MVP status</h2>
        <p className="mt-2 text-muted-foreground">Nudge is an early local-first prototype built for user validation; please use brief notes and avoid entering sensitive personal data.</p>
      </footer>
    </div>
  </Shell>;
}
