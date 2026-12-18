import { Link } from "@tanstack/react-router";
import { useNudge } from "@/lib/nudge/store";
import { PrimaryButton, ProfileLink, Shell, Wordmark } from "./ui";

export function NoEventSelected({ kind }: { kind: "prep" | "nudge" }) {
  const { events } = useNudge();
  const hasEvents = events.length > 0;
  return (
    <Shell>
      <header className="flex items-center justify-between">
        <Wordmark />
        <ProfileLink />
      </header>
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.1em] text-primary">
        {kind === "prep" ? "Before you walk in" : "While at the event"}
      </p>
      <h1 className="mt-2 font-display text-3xl">
        {hasEvents ? "Choose an event first" : kind === "prep" ? "Quick event prep" : "Calm in-room support"}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {kind === "prep"
          ? "Get a 1-minute cheat sheet tailored to a specific event: natural ways to introduce yourself, conversation starters, and an easy first move."
          : "Standing at an event and unsure what to do next? Tap what’s happening in the room to get one small, low-pressure move — and save promising conversations right away."}
      </p>
      <Link to={hasEvents ? "/" : "/events/new"} className="mt-6 block">
        <PrimaryButton type="button">{hasEvents ? "Choose an event" : "Add an event"}</PrimaryButton>
      </Link>
    </Shell>
  );
}
