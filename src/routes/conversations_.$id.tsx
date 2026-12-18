import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { GhostButton, PrimaryButton, Shell } from "@/components/nudge/ui";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { actions, useNudge } from "@/lib/nudge/store";
import { ConversationAfter } from "@/components/nudge/conversation-after";

export const Route = createFileRoute("/conversations_/$id")({
  head: () => ({ meta: [
    { title: "Saved conversation — Nudge" },
    { name: "description", content: "Read and edit a saved conversation note with its original event context." },
    { property: "og:title", content: "Saved conversation — Nudge" },
    { property: "og:description", content: "Remember what mattered, in your own words." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: ConversationDetail,
});

function ConversationDetail() {
  const { id } = Route.useParams();
  const { events, hydrated, isDemo } = useNudge();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [afterOpen, setAfterOpen] = useState(false);
  const event = events.find((item) => item.conversations?.some((capture) => capture.id === id));
  const capture = event?.conversations?.find((item) => item.id === id);
  if (!hydrated) return <div className="min-h-screen bg-background" />;
  return <Shell>
    <Link to="/conversations" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />People</Link>
    {!capture || !event ? <h1 className="mt-8 font-display text-3xl">Conversation not found</h1> : <>
      <h1 className="mt-6 break-words font-display text-3xl">{capture.name}</h1>
      <p className="mt-3 break-words text-sm text-muted-foreground">{event.name}</p>
      <p className="mt-1 text-xs text-muted-foreground">{new Date(capture.capturedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</p>
      {capture.personId && (
        <Link to="/people/$id" params={{ id: capture.personId }} className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-primary">
          Open {capture.name}’s full relationship page →
        </Link>
      )}
      <section className={`mt-7 border-y border-border py-6 ${afterOpen ? "hidden" : ""}`}>
        {editing ? <form onSubmit={(e) => {
          e.preventDefault();
          if (actions.editConversation(event.id, id, draft)) { setEditing(false); setError(""); }
          else setError("Couldn’t save your changes. Your note is still here — please try again.");
        }}>
          <label htmlFor="saved-note" className="mb-3 block text-sm font-medium">Captured note</label>
          <textarea id="saved-note" rows={7} value={draft} onChange={(e) => setDraft(e.target.value)} className="w-full resize-y rounded-xl border border-input bg-card px-4 py-3 text-base leading-relaxed outline-none focus:border-primary" />
          <PrimaryButton type="submit" disabled={!draft.trim()} className="mt-4">Save changes</PrimaryButton>
          <GhostButton type="button" onClick={() => { setEditing(false); setError(""); }} className="mt-2 border-0 bg-transparent text-muted-foreground">Cancel</GhostButton>
        </form> : <><h2 className="text-sm font-medium">Captured note</h2><p className="mt-3 whitespace-pre-wrap break-words text-base leading-relaxed">{capture.note}</p></>}
      </section>
      {!afterOpen && <p className="mt-5 text-sm"><span className="text-muted-foreground">Connected: </span>{capture.connectionStatus ?? "Not yet"}</p>}
      {!editing && <ConversationAfter key={`${id}-${isDemo}`} capture={capture} event={event} isDemo={isDemo} onBusy={setAfterOpen} />}
      {error && <p role="alert" className="mt-4 text-sm text-muted-foreground">{error}</p>}
      {!editing && !afterOpen && <GhostButton onClick={() => { setDraft(capture.note); setEditing(true); setError(""); }} className="mt-6 flex min-h-11 items-center justify-center gap-2"><Pencil className="h-4 w-4" />Edit note</GhostButton>}
      {!afterOpen && <GhostButton onClick={() => setDeleting(true)} className="mt-3 flex min-h-11 items-center justify-center gap-2 border-0 bg-transparent text-sm text-muted-foreground"><Trash2 className="h-4 w-4" />Delete conversation</GhostButton>}
      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent className="w-[calc(100%-2.5rem)] max-w-sm rounded-lg shadow-soft">
          <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
          <AlertDialogDescription>This removes the saved note for {capture.name}. You can’t undo this.</AlertDialogDescription>
          <PrimaryButton onClick={() => {
            if (actions.deleteConversation(event.id, id)) { setDeleting(false); void navigate({ to: "/conversations" }); }
            else { setDeleting(false); setError("Couldn’t delete this conversation. Please try again."); }
          }}>Delete conversation</PrimaryButton>
          <AlertDialogCancel>Keep conversation</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </>}
  </Shell>;
}