import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Calendar, Compass, NotebookPen } from "lucide-react";
import { actions, useNudge } from "@/lib/nudge/store";
import { EventsList } from "@/components/nudge/events-list";
import { GhostButton, PrimaryButton, ProfileLink, Shell, Wordmark } from "@/components/nudge/ui";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nudge — Small steps. Real connections." },
      { name: "description", content: "An AI networking companion that helps you prepare for events and get unstuck in the room." },
      { property: "og:title", content: "Nudge — Small steps. Real connections." },
      { property: "og:description", content: "Prepare in 30 seconds and get a gentle nudge when you're standing alone at an event." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { profile, events, hydrated, isDemo } = useNudge();
  if (!hydrated) return <div className="min-h-screen bg-background" />;
  if (!profile) return <Welcome />;
  return (
    <Shell>
      <header className="flex items-center justify-between">
        <Wordmark />
        <ProfileLink />
      </header>
      <EventsList events={events} isDemo={isDemo} />
    </Shell>
  );
}

const JOURNEY = [
  { label: "Before", text: "Quick event prep", icon: Calendar },
  { label: "During", text: "One small next step", icon: Compass },
  { label: "After", text: "Remember & follow up", icon: NotebookPen },
];

function Welcome() {
  const nav = useNavigate();
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-5 px-5 py-5 text-foreground">
      <header className="-mb-1 motion-safe:animate-rise">
        <h1><Wordmark className="text-5xl tracking-normal" /></h1>
        <p className="mt-2 text-lg text-muted-foreground">Small steps. Real connections.</p>
        <p className="mt-5 text-balance font-sans text-[28px] font-semibold leading-[1.2] text-foreground">Your calm companion for networking events.</p>
      </header>
      <ol aria-label="Your event journey" className="grid grid-cols-3 gap-3 border-y border-border py-5">
        {JOURNEY.map(({ label, text, icon: Icon }) => (
          <li key={label} className="min-w-0">
            <Icon aria-hidden="true" className="mb-3 h-6 w-6 text-primary" strokeWidth={1.7} />
            <p className="text-xs font-semibold uppercase text-primary">{label}</p>
            <p className="mt-1.5 text-sm font-medium leading-snug">{text}</p>
          </li>
        ))}
      </ol>
      <div>
        <PrimaryButton className="hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring" onClick={() => nav({ to: "/onboarding" })}>Get started</PrimaryButton>
        <p className="mt-1 text-center text-[13px] text-muted-foreground">Set up in about a minute.</p>
        <GhostButton className="mt-4 hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring" onClick={() => { actions.startDemo(); void nav({ to: "/demo" }); }}>Try the demo</GhostButton>
        <p className="mt-1 text-center text-[11px] text-muted-foreground">No sign-up · Sample data</p>
      </div>
    </main>
  );
}
