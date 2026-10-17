import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Calendar, MapPin, Plus } from "lucide-react";
import { actions, useNudge } from "@/lib/nudge/store";
import { shortTarget } from "@/lib/nudge/content";
import { Card, GhostButton, PrimaryButton, Shell, Wordmark } from "@/components/nudge/ui";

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

const JOURNEY: [string, string][] = [
  ["Before", "30-second event prep"],
  ["During", "One small next step"],
  ["After", "Remember & follow up"],
];

function Welcome() {
  const nav = useNavigate();
  return (
    <Shell nav={false}>
      <div className="flex flex-1 flex-col justify-center py-6">
        <div className="animate-rise">
          <Wordmark className="text-5xl" />
          <p className="mt-2 text-lg text-muted-foreground">Small steps. Real connections.</p>
          <p className="mt-6 font-display text-[22px] leading-snug">Your calm companion for networking events.</p>
        </div>
        <div className="animate-rise mt-8 space-y-2.5 [animation-delay:120ms]">
          {JOURNEY.map(([k, v]) => (
            <div key={k} className="flex items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-soft">
              <span className="w-16 shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-primary">{k}</span>
              <span className="text-[15px] font-medium leading-snug">{v}</span>
            </div>
          ))}
        </div>
      </div>
      <PrimaryButton onClick={() => nav({ to: "/onboarding" })}>Get started</PrimaryButton>
      <p className="mt-3 text-center text-sm text-muted-foreground">Takes less than a minute to set up.</p>
      <GhostButton className="mt-4 bg-transparent" onClick={() => { const id = actions.startDemo(); void nav({ to: "/prep/$id", params: { id } }); }}>Try the demo</GhostButton>
      <p className="mt-2 text-center text-xs text-muted-foreground">Uses fictional sample data.</p>
    </Shell>
  );
}
