import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Calendar, MapPin, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { actions } from "@/lib/nudge/store";
import type { NudgeEvent, Person } from "@/lib/nudge/types";
import { eventDateLabel, eventGroups, explicitGoal, eventSection, shortVenue } from "@/lib/nudge/events-list";
import { dueFollowUp, localToday } from "@/lib/nudge/relationship-follow-up";
import { EVENT_FIELDS } from "@/lib/nudge/event-input";
import { Card, GhostButton, PrimaryButton } from "./ui";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel } from "@/components/ui/alert-dialog";

function eventFollowUpSummary(item: NudgeEvent, people: Person[] | undefined, today: string): string | null {
  if (!people?.length || !item.conversations?.length) return null;
  const personIds = new Set(item.conversations.map((c) => c.personId).filter((v): v is string => Boolean(v)));
  const eventPeople = people.filter((p) => personIds.has(p.id));
  if (!eventPeople.length) return null;
  let dueCount = 0;
  let activeCount = 0;
  for (const person of eventPeople) {
    const f = person.followUp;
    const hasOpenCommitment =
      person.memory.some((m) => !m.stale && m.decision === "approved" && m.category === "commitment") &&
      !(f?.outcomes ?? []).some((o) => o.kind === "commitment_completed");
    if (dueFollowUp(person, today)) {
      dueCount += 1;
    } else if (f?.status === "draft_ready" || f?.status === "later" || hasOpenCommitment) {
      activeCount += 1;
    }
  }
  if (dueCount > 0) return `${dueCount} follow-up${dueCount === 1 ? "" : "s"} due · Open Follow-ups →`;
  if (activeCount > 0) return `${activeCount} follow-up${activeCount === 1 ? "" : "s"} planned · Open Follow-ups →`;
  return null;
}

export function EventsList({ events, people, isDemo }: { events: NudgeEvent[]; people?: Person[] | undefined; isDemo: boolean }) {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<NudgeEvent | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");
  const event = events.find((item) => item.id === selected);
  const remove = events.find((item) => item.id === deleting);
  const now = new Date();
  const today = localToday(now);
  return <>
    <div className="mt-8 flex items-center justify-between gap-3">
      <h1 className="font-display text-3xl leading-tight">Your events</h1>
      {events.length > 0 && <Button asChild variant="ghost" className="min-h-11 shrink-0 px-2 text-primary"><Link to="/events/new"><Plus aria-hidden="true" />Add an event</Link></Button>}
    </div>
    {events.length === 0 ? <div className="mt-3">
      <p className="text-sm text-muted-foreground">Add an event when you’re ready to prepare.</p>
      {!isDemo && <PrimaryButton className="mt-6" onClick={() => void navigate({ to: "/events/new" })}>Add an event</PrimaryButton>}
      <section aria-label="How events feed your relationships" className="mt-7 rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">Inside every event</h2>
        <div className="mt-3.5 space-y-3.5 text-sm">
          <div>
            <p className="font-semibold text-foreground">Prep <span className="font-normal text-muted-foreground">· Before you go</span></p>
            <p className="mt-0.5 text-muted-foreground">1-minute intros, conversation starters, and a calm goal.</p>
          </div>
          <div>
            <p className="font-semibold text-foreground">Coach <span className="font-normal text-muted-foreground">· At the event</span></p>
            <p className="mt-0.5 text-muted-foreground">One small next step when everyone’s in groups or a chat stalls, plus quick note capture for People.</p>
          </div>
        </div>
        {!isDemo && (
          <Link to="/conversations" search={{}} className="mt-4 inline-flex min-h-11 items-center border-t border-border pt-3 text-sm font-medium text-primary">
            Record a recent conversation in People →
          </Link>
        )}
      </section>
    </div> : <div className="mt-7 space-y-7">
      {eventGroups(events, now).map((group) => <section key={group.label} aria-label={group.label}>
        <h2 className="mb-3 text-xs font-semibold uppercase text-muted-foreground">{group.label}</h2>
        <div className="space-y-3">{group.events.map((item) => {
          const goal = explicitGoal(item);
          const venue = shortVenue(item.venue);
          const count = item.conversations?.length ?? 0;
          const followUpBridge = eventFollowUpSummary(item, people, today);
          return <Card key={item.id} className="relative p-0">
            <Button variant="ghost" className="block h-auto w-full whitespace-normal rounded-t-3xl rounded-b-none p-4 pr-14 text-left" onClick={() => { actions.setActive(item.id); setSelected(item.id); setDraft(null); setError(""); }} aria-label={`View details for ${item.name}`}>
              <h3 className="break-words text-lg font-semibold leading-snug">{item.name}</h3>
              <div className="mt-2 space-y-1 text-sm font-normal text-muted-foreground">
                <p className="flex items-start gap-1.5"><Calendar aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span className="break-words">{eventDateLabel(item, now)}</span></p>
                {venue && <p className="flex items-start gap-1.5"><MapPin aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span className="break-words">{venue}</span></p>}
              </div>
              {goal && <p className="mt-3 break-words text-xs font-normal text-muted-foreground">Goal · {goal}</p>}
              {eventSection(item, now) === "Past" && count > 0 && <p className="mt-3 text-xs font-normal text-muted-foreground">{count} conversation{count === 1 ? "" : "s"} saved</p>}
            </Button>
            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="absolute right-2 top-2 h-11 w-11 text-muted-foreground" aria-label={`More options for ${item.name}`} title="Event options"><MoreHorizontal aria-hidden="true" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end"><DropdownMenuItem className="min-h-11" onSelect={() => { setSelected(item.id); setDraft({ ...item }); setError(""); }}><Pencil />Edit event</DropdownMenuItem><DropdownMenuItem className="min-h-11" onSelect={() => { setDeleting(item.id); setError(""); }}><Trash2 />Delete event</DropdownMenuItem></DropdownMenuContent>
            </DropdownMenu>
            {followUpBridge && (
              <div className="border-t border-border/70 bg-primary/[0.04] px-4 py-2">
                <Link
                  to="/follow-ups"
                  className="inline-flex min-h-8 items-center text-xs font-medium text-primary hover:underline"
                >
                  {followUpBridge}
                </Link>
              </div>
            )}
            <div className="grid grid-cols-3 divide-x divide-border border-t border-border">
              <Button
                variant="ghost"
                aria-label="Prep"
                className={`flex min-h-14 h-auto flex-col items-center justify-center gap-0.5 rounded-none rounded-bl-3xl px-2 py-2.5 text-center ${
                  isDemo && count === 0 ? "bg-primary/[0.06] ring-1 ring-inset ring-primary/35" : ""
                }`}
                onClick={() => { actions.setActive(item.id); void navigate({ to: "/prep/$id", params: { id: item.id } }); }}
              >
                <span className="text-sm font-semibold text-primary">Prep</span>
                <span className="text-[11px] font-normal text-muted-foreground">Before you go</span>
              </Button>
              <Button
                variant="ghost"
                aria-label="Coach"
                className="flex min-h-14 h-auto flex-col items-center justify-center gap-0.5 rounded-none px-2 py-2.5 text-center"
                onClick={() => { actions.setActive(item.id); void navigate({ to: "/room/$id", params: { id: item.id } }); }}
              >
                <span className="text-sm font-semibold text-primary">Coach</span>
                <span className="text-[11px] font-normal text-muted-foreground">At the event</span>
              </Button>
              <Button
                variant="ghost"
                aria-label={count > 0 ? `People (${count})` : "+ Add person"}
                className="flex min-h-14 h-auto flex-col items-center justify-center gap-0.5 rounded-none rounded-br-3xl px-2 py-2.5 text-center"
                onClick={() => {
                  actions.setActive(item.id);
                  void navigate({
                    to: "/conversations",
                    search: count > 0 ? { event: item.id } : { event: item.id, record: "1" },
                  });
                }}
              >
                <span className="text-sm font-medium text-foreground">{count > 0 ? `People (${count})` : "+ Add person"}</span>
                <span className="text-[11px] font-normal text-muted-foreground">After you meet</span>
              </Button>
            </div>
          </Card>;
        })}</div>
      </section>)}
    </div>}
    <Dialog open={!!event} onOpenChange={(open) => { if (!open) { setSelected(null); setDraft(null); setError(""); } }}>
      <DialogContent className="max-h-[85svh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg shadow-soft">
        <DialogTitle className="pr-6 break-words font-display text-2xl font-normal">{draft ? "Edit event" : event?.name}</DialogTitle>
        <DialogDescription>{draft ? "Update your confirmed event details." : "Event details"}</DialogDescription>
        {draft ? <form className="space-y-3" onSubmit={(submit) => {
          submit.preventDefault();
          if (!draft.name.trim()) return;
          if (actions.updateEvent(draft.id, { name: draft.name.trim(), dateText: draft.dateText?.trim() || undefined, date: undefined, venue: draft.venue?.trim() || undefined, topic: draft.topic?.trim() || undefined, language: draft.language?.trim() || undefined, networkingText: draft.networkingText?.trim() || undefined, registrationText: draft.registrationText?.trim() || undefined })) { setDraft(null); setError(""); }
          else setError("Couldn’t save your changes. Please try again.");
        }}>
          {EVENT_FIELDS.map(({ key, label }) => <div key={key}><label htmlFor={`edit-${key}`} className="mb-1 block text-sm font-medium">{label}</label><input id={`edit-${key}`} value={draft[key] ?? (key === "dateText" ? draft.date ?? "" : "")} maxLength={300} onChange={(change) => setDraft({ ...draft, [key]: change.target.value })} className="w-full rounded-xl border border-input bg-card px-3 py-2.5 text-base outline-none focus:border-primary" /></div>)}
          <PrimaryButton type="submit" disabled={!draft.name.trim()}>Save changes</PrimaryButton><GhostButton type="button" onClick={() => { setDraft(null); setError(""); }}>Cancel</GhostButton>
        </form> : event && <>
          <dl className="space-y-4 text-sm">{[["When", event.dateText || event.date], ["Where", event.venue], ["Topics", event.topic], ["Language", event.language], ["Networking from", event.networkingText], ["Registration", event.registrationText], ["Goal", explicitGoal(event)]].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="text-xs uppercase text-muted-foreground">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words">{value}</dd></div>)}</dl>
          <GhostButton onClick={() => setSelected(null)}>Back to events</GhostButton>
        </>}
        {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}
      </DialogContent>
    </Dialog>
    <AlertDialog open={!!remove} onOpenChange={(open) => { if (!open) { setDeleting(null); setError(""); } }}>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-lg shadow-soft">
        <AlertDialogTitle>Delete this event?</AlertDialogTitle><AlertDialogDescription>This removes {remove?.name} and its saved conversations. You can’t undo this.</AlertDialogDescription>
        <PrimaryButton onClick={() => { if (remove && actions.deleteEvent(remove.id)) { setDeleting(null); setError(""); } else setError("Couldn’t delete this event. Please try again."); }}>Delete event</PrimaryButton><AlertDialogCancel>Keep event</AlertDialogCancel>
        {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}
      </AlertDialogContent>
    </AlertDialog>
  </>;
}