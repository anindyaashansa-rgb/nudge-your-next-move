import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Shell } from "@/components/nudge/ui";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [
    { title: "Privacy & your data — Nudge" },
    { name: "description", content: "How Nudge uses your context, browser storage and AI, and how to edit or remove your data." },
    { property: "og:title", content: "Privacy & your data — Nudge" },
    { property: "og:description", content: "Understand Nudge’s MVP data storage, AI processing and your controls." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return <Shell>
    <Link to="/profile" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"><ArrowLeft aria-hidden="true" className="h-4 w-4" />Profile</Link>
    <h1 className="mt-4 font-display text-3xl">Privacy</h1>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Nudge uses only the context needed to help you prepare for, navigate, and remember networking events.</p>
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
        <h2 id="privacy-notes" className="border-b border-border pb-2 text-base font-semibold">Conversation notes</h2>
        <p className="mt-2">Names or nicknames, rough notes, capture times, optional connection status, confirmed reviews and follow-up drafts or status help you remember conversations and decide whether to follow up.</p>
        <p className="mt-2 text-muted-foreground">Notes may mention someone you met. Keep them brief and avoid sensitive, confidential or unnecessary personal details. Saving a rough note does not use AI.</p>
      </section>
      <section aria-labelledby="privacy-ai">
        <h2 id="privacy-ai" className="border-b border-border pb-2 text-base font-semibold">AI use</h2>
        <p className="mt-2">Nudge uses AI to extract event details, tailor preparation, interpret custom situations, propose conversation reviews and draft follow-ups.</p>
        <p className="mt-2">Event extraction uses the text you submit. Preparation and in-room requests use relevant profile and event context, plus the situation or clarification you provide. Requested reviews and follow-ups use the saved name, note and relevant event context; follow-ups also use your confirmed review.</p>
        <p className="mt-2">Confirming an event can start AI preparation. Conversation AI runs only when you request a review or generate a follow-up. The fictional demo uses fixed samples, not live AI.</p>
        <p className="mt-2">Review AI-generated suggestions before relying on them. Event details and conversation interpretations remain proposals until you approve or edit them where confirmation is required. Nothing is sent automatically.</p>
      </section>
      <section aria-labelledby="privacy-storage">
        <h2 id="privacy-storage" className="border-b border-border pb-2 text-base font-semibold">Data storage</h2>
        <p className="mt-2">Your profile, events, preparation and saved conversation records are currently stored in this browser for this MVP. They are not synced across devices. Anyone with access to this browser may be able to access them.</p>
        <p className="mt-2">When you use an AI-powered feature, the relevant context for that request may be sent through Nudge’s server to the AI service so the requested output can be generated. Resetting browser data does not delete any service-side request logs.</p>
        <p className="mt-2 text-muted-foreground">AI-service retention and processing locations have not yet been verified for this MVP. We do not claim that all data stays on your device.</p>
        <p className="mt-2">Fictional demo data is separate, stored for this browser tab, and recreated when you restart the demo. Your appearance preference is also saved in this browser.</p>
        <p className="mt-2 text-muted-foreground">Nudge currently loads fonts from Google Fonts, which receives a request from your browser. Hosting and error-reporting services may also process technical information; their retention has not yet been verified.</p>
      </section>
      <section aria-labelledby="privacy-controls">
        <h2 id="privacy-controls" className="border-b border-border pb-2 text-base font-semibold">Your controls</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>Edit your answers from Profile.</li>
          <li>Edit or delete an event from Events. Deleting an event also removes its saved conversations.</li>
          <li>Edit a rough note or delete an individual record from Conversations.</li>
          <li>Edit and confirm a proposed review, then edit, save or copy a follow-up draft. Nudge never sends messages for you.</li>
          <li>Reset Nudge data in Profile to remove your profile, events, preparation, active event, conversations, reviews, drafts and status from this browser. Deletions and reset ask for confirmation and cannot be undone.</li>
        </ul>
      </section>
      <footer className="border-t border-border pt-4">
        <h2 className="text-base font-semibold">Questions about your data?</h2>
        <p className="mt-2 text-muted-foreground">A privacy contact has not yet been configured for this competition MVP.</p>
      </footer>
    </div>
  </Shell>;
}