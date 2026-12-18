import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { actions, useNudge } from "@/lib/nudge/store";
import { relationshipCaptures } from "@/lib/nudge/relationship-memory";
import { connectionLabel } from "@/lib/nudge/conversation-capture";
import { ProfileLink, Shell } from "@/components/nudge/ui";
import { Button } from "@/components/ui/button";
import { RelationshipMemoryReview } from "@/components/nudge/relationship-memory-review";
import { RelationshipFollowUp } from "@/components/nudge/relationship-follow-up";
import { RelationshipCapture } from "@/components/nudge/relationship-capture";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/people/$id")({
  head: () => ({
    meta: [
      { title: "Relationship history — Nudge" },
      { name: "description", content: "Keep original encounters, approved memory and meaningful reconnection together." },
      { property: "og:title", content: "Relationship history — Nudge" },
      { property: "og:description", content: "Your encounters and approved relationship context." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PersonPage,
});

function PersonPage() {
  const { id } = Route.useParams();
  const state = useNudge();
  const nav = useNavigate();
  const [adding, setAdding] = useState(false);
  const [linking, setLinking] = useState(false);
  const [editingDetails, setEditingDetails] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [roleDraft, setRoleDraft] = useState("");
  const [companyDraft, setCompanyDraft] = useState("");
  const [targetPersonId, setTargetPersonId] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [editId, setEditId] = useState("");
  const [editNote, setEditNote] = useState("");
  const [removeId, setRemoveId] = useState("");

  const person = state.people?.find((p) => p.id === id);
  const otherPeople = (state.people ?? []).filter((p) => p.id !== id);
  const rows = relationshipCaptures(state)
    .filter((x) => x.capture.personId === id)
    .sort((a, b) => b.capture.capturedAt - a.capture.capturedAt);

  if (!state.hydrated) return <Shell><span /></Shell>;
  const chosenTarget =
    targetPersonId && otherPeople.some((p) => p.id === targetPersonId) ? targetPersonId : (otherPeople[0]?.id ?? "");

  return (
    <Shell>
      <header className="flex items-center justify-between">
        <Link to="/conversations" search={{}} className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" />
          People
        </Link>
        <ProfileLink />
      </header>

      {!person ? (
        <h1 className="mt-8 font-display text-3xl">Person not found</h1>
      ) : (
        <>
          <div className="mt-4 flex items-start justify-between gap-3">
            <div>
              <h1 className="break-words font-display text-[28px] leading-tight sm:text-3xl">{person.name}</h1>
              <p className="mt-0.5 text-xs text-muted-foreground">Saved automatically on this device</p>
            </div>
            {!editingDetails && (
              <Button
                variant="ghost"
                className="min-h-11 shrink-0 text-xs text-primary"
                onClick={() => {
                  setNameDraft(person.name);
                  setRoleDraft(person.role ?? "");
                  setCompanyDraft(person.company ?? "");
                  setEditingDetails(true);
                  setError("");
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit details
              </Button>
            )}
          </div>

          {editingDetails ? (
            <form
              className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  actions.updatePersonDetails(
                    person.id,
                    { name: nameDraft, role: roleDraft || null, company: companyDraft || null },
                    state.isDemo,
                  )
                ) {
                  setEditingDetails(false);
                  setError("");
                } else {
                  setError("Couldn’t save details. Your previous details are unchanged.");
                }
              }}
            >
              <label className="block text-xs font-medium text-muted-foreground">
                Name
                <input
                  aria-label="Person name"
                  required
                  maxLength={120}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus:border-primary"
                />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-muted-foreground">
                  Role (optional)
                  <input
                    aria-label="Recorded role"
                    maxLength={120}
                    placeholder="Not recorded"
                    value={roleDraft}
                    onChange={(e) => setRoleDraft(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
                <label className="block text-xs font-medium text-muted-foreground">
                  Company or context (optional)
                  <input
                    aria-label="Recorded company"
                    maxLength={120}
                    placeholder="Not recorded"
                    value={companyDraft}
                    onChange={(e) => setCompanyDraft(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  />
                </label>
              </div>
              <p className="text-xs text-muted-foreground">
                Only enter details you know for sure. Blank fields stay marked as Not recorded.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-11" disabled={!nameDraft.trim()}>
                  Save details
                </Button>
                <Button type="button" variant="ghost" className="min-h-11" onClick={() => setEditingDetails(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <section aria-label="Recorded details" className="mt-3 rounded-2xl border border-border bg-card px-3.5 py-2.5">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Role</dt>
                  <dd className={`mt-0.5 break-words ${person.role ? "font-medium text-foreground" : "italic text-muted-foreground"}`}>
                    {person.role || "Not recorded"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Company / Context</dt>
                  <dd className={`mt-0.5 break-words ${person.company ? "font-medium text-foreground" : "italic text-muted-foreground"}`}>
                    {person.company || "Not recorded"}
                  </dd>
                </div>
              </dl>
              <p className="mt-1.5 border-t border-border/60 pt-1.5 text-[11px] text-muted-foreground">
                Recorded by you · Unknown details are never guessed by AI
              </p>
            </section>
          )}

          <RelationshipMemoryReview
            person={person}
            captures={rows.map((x) => x.capture)}
            events={state.events}
            isDemo={state.isDemo}
          />

          <RelationshipFollowUp
            key={`${person.id}-${person.followUp?.reasonId ?? ""}`}
            state={state}
            person={person}
            isDemo={state.isDemo}
          />

          <section className="mt-7 border-t border-border pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h2 className="font-display text-2xl">Interaction history</h2>
                <span className="text-xs text-muted-foreground">
                  {rows.length} {rows.length === 1 ? "note" : "notes"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  className="min-h-10 px-3 text-xs"
                  onClick={() => {
                    setAdding(!adding);
                    setLinking(false);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add interaction
                </Button>
                {otherPeople.length > 0 && (
                  <Button
                    variant="outline"
                    className="min-h-10 px-3 text-xs"
                    onClick={() => {
                      setLinking(!linking);
                      setAdding(false);
                      setError("");
                    }}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Link to existing person
                  </Button>
                )}
              </div>
            </div>

            {adding && (
              <RelationshipCapture
                state={state}
                person={person}
                isDemo={state.isDemo}
                onDone={() => setAdding(false)}
              />
            )}

            {linking && otherPeople.length > 0 && (
              <form
                className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chosenTarget) return;
                  if (actions.mergePerson(person.id, chosenTarget, state.isDemo)) {
                    setLinking(false);
                    void nav({ to: "/people/$id", params: { id: chosenTarget } });
                  } else {
                    setError("Couldn’t combine records. Your notes are unchanged.");
                  }
                }}
              >
                <label className="block text-sm font-medium">
                  Combine {person.name}’s notes with:
                  <select
                    aria-label="Combine into existing person"
                    value={chosenTarget}
                    onChange={(e) => setTargetPersonId(e.target.value)}
                    className="mt-2 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-base"
                  >
                    {otherPeople.map((other) => (
                      <option key={other.id} value={other.id}>
                        {other.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-xs text-muted-foreground">
                  Only combine records when you’re sure they are the same person. Nothing is merged automatically.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button className="min-h-11">Combine history</Button>
                  <Button type="button" variant="ghost" className="min-h-11" onClick={() => setLinking(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            )}

            <div className="mt-3 space-y-3">
              {rows.map(({ capture, event }) => {
                const conn = connectionLabel(capture.connectionStatus);
                return (
                  <article key={capture.id} className="rounded-2xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="break-words text-xs font-semibold text-primary">
                        {event ? (
                          <Link to="/conversations" search={{ event: event.id }} className="hover:underline">
                            {event.name}
                          </Link>
                        ) : (
                          "Outside an event"
                        )}{" "}
                        · {new Date(capture.capturedAt).toLocaleDateString()}
                      </p>
                      <span className="text-[11px] text-muted-foreground">Recorded by you</span>
                    </div>

                    {editId === capture.id ? (
                      <form
                        className="mt-3 space-y-2.5"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (actions.editInteraction(capture.id, editNote, state.isDemo)) {
                            setEditId("");
                            setError("");
                          } else {
                            setError("Couldn’t save your note. Your previous note is unchanged.");
                          }
                        }}
                      >
                        <textarea
                          aria-label="Edit interaction note"
                          maxLength={4000}
                          rows={4}
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          className="w-full rounded-xl border border-input bg-background p-3 text-base outline-none focus:border-primary"
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button className="min-h-11" disabled={!editNote.trim()}>
                            Save note
                          </Button>
                          <Button type="button" variant="ghost" className="min-h-11" onClick={() => setEditId("")}>
                            Cancel
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed">{capture.note}</p>
                    )}

                    {conn && <p className="mt-2 text-xs text-muted-foreground">{conn}</p>}

                    {capture.originalNote && capture.originalNote !== capture.note && (
                      <details className="mt-2.5 border-t border-border/60 pt-2 text-xs text-muted-foreground">
                        <summary className="cursor-pointer py-1">Original note & revisions preserved</summary>
                        <p className="mt-1.5 whitespace-pre-wrap break-words">Original: {capture.originalNote}</p>
                        {capture.revisions?.map((r, i) => (
                          <p key={i} className="mt-1.5 break-words">
                            Revision {r.revision + 1}: {r.note}
                          </p>
                        ))}
                      </details>
                    )}

                    {editId !== capture.id && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-border/60 pt-2">
                        <Button
                          variant="ghost"
                          className="min-h-10 px-2.5 text-xs"
                          onClick={() => {
                            setEditId(capture.id);
                            setEditNote(capture.note);
                          }}
                        >
                          Edit note
                        </Button>
                        <Button
                          variant="ghost"
                          className="min-h-10 px-2.5 text-xs text-muted-foreground"
                          onClick={() => setRemoveId(capture.id)}
                        >
                          Delete note
                        </Button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          <Button
            variant="ghost"
            className="mt-8 min-h-11 text-destructive"
            onClick={() => setDeleting(true)}
          >
            <Trash2 />
            Delete person and history
          </Button>

          <AlertDialog
            open={deleting || Boolean(removeId)}
            onOpenChange={(open) => {
              if (!open) {
                setDeleting(false);
                setRemoveId("");
              }
            }}
          >
            <AlertDialogContent>
              <AlertDialogTitle>
                {removeId ? "Delete this interaction note?" : "Delete this person and history?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {removeId
                  ? "This removes the note and any memory suggestions derived from it."
                  : "This removes linked interactions, notes, memory, drafts, reminders and outcomes from this browser."}{" "}
                This cannot be undone.
              </AlertDialogDescription>
              <Button
                variant="destructive"
                className="min-h-11"
                onClick={() => {
                  const ok = removeId
                    ? actions.deleteInteraction(removeId, state.isDemo)
                    : actions.deletePerson(id, state.isDemo);
                  if (ok) {
                    setRemoveId("");
                    setDeleting(false);
                    if (!removeId) void nav({ to: "/conversations", search: {} });
                  } else {
                    setError("Couldn’t delete. Your records are unchanged.");
                  }
                }}
              >
                Confirm deletion
              </Button>
              <AlertDialogCancel>Keep records</AlertDialogCancel>
              {error && <p role="alert" className="text-sm">{error}</p>}
            </AlertDialogContent>
          </AlertDialog>

          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        </>
      )}
    </Shell>
  );
}
