import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Calendar, Compass, MapPin, NotebookPen, Plus } from "lucide-react";
import { actions, useNudge } from "@/lib/nudge/store";
import { shortTarget } from "@/lib/nudge/content";
import { Card, GhostButton, PrimaryButton, ProfileLink, Shell, Wordmark } from "@/components/nudge/ui";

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
      <h1 className="mt-8 font-display text-3xl leading-tight">Your events</h1>
      <p className="mt-1 text-muted-foreground">One or two good conversations is enough.</p>

      {!isDemo && <Link to="/events/new" className="mt-6 flex items-center gap-3 rounded-3xl border-2 border-dashed border-primary/40 bg-primary/5 p-5 text-primary transition active:scale-[0.98]">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><Plus className="h-5 w-5" /></span>
        <span className="font-semibold">Add an event</span>
      </Link>}

      <div className="mt-4 space-y-3">
        {events.map((e) => (
          <Card key={e.id} className="p-0">
            <Link to="/prep/$id" params={{ id: e.id }} className="block p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{e.type}</p>
              <p className="mt-1 text-lg font-semibold leading-snug">{e.name}</p>
              {e.isSample && <p className="mt-1 text-xs text-muted-foreground">Fictional sample event</p>}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {e.date && <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{new Date(e.date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>}
                {e.venue && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{e.venue}</span>}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="rounded-full bg-muted px-3 py-1 text-xs">Target: {shortTarget(e.target)}</span>
                {e.steps > 0 && <span className="text-xs text-primary">{e.steps} step{e.steps > 1 ? "s" : ""} taken</span>}
              </div>
            </Link>
            <Link to="/room/$id" params={{ id: e.id }} className="flex items-center justify-between border-t border-border px-5 py-3.5 text-sm font-semibold text-primary">
              I'm here — give me a nudge <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
        ))}
        {events.length === 0 && <p className="pt-6 text-center text-sm text-muted-foreground">No events yet.</p>}
      </div>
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
