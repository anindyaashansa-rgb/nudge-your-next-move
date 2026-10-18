import { Link } from "@tanstack/react-router";
import { ProfileLink, Shell, Wordmark } from "./ui";
import { Button } from "@/components/ui/button";

export function NoEventSelected({ kind }: { kind: "prep" | "nudge" }) {
  return <Shell>
    <header className="flex items-center justify-between"><Wordmark /><ProfileLink /></header>
    <h1 className="mt-8 font-display text-3xl">No event selected</h1>
    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{kind === "prep" ? "Choose an event to view or prepare for it." : "Choose the event you’re at to get help with your next move."}</p>
    <Button asChild className="mt-6 min-h-12"><Link to="/">Choose an event</Link></Button>
  </Shell>;
}