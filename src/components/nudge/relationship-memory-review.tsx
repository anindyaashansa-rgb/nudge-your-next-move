import { useState } from "react";
import { Check, Pencil, Plus, Sparkles, X } from "lucide-react";
import type { ConversationCapture, MemoryItem, NudgeEvent, Person } from "@/lib/nudge/types";
import { actions } from "@/lib/nudge/store";
import { aiGenerate } from "@/lib/nudge/ai.functions";
import {
  isDuplicateMemory,
  localMemoryProposals,
  MEMORY_CATEGORY_LABELS,
  validateMemoryProposal,
} from "@/lib/nudge/relationship-memory";
import { Button } from "@/components/ui/button";

export function RelationshipMemoryReview({
  person,
  captures,
  events,
  isDemo,
}: {
  person: Person;
  captures: ConversationCapture[];
  events?: NudgeEvent[] | undefined;
  isDemo: boolean;
}) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [addingManual, setAddingManual] = useState(false);
  const [text, setText] = useState("");
  const [category, setCategory] = useState<"interest" | "commitment" | "reason">("reason");
  const [sourceId, setSourceId] = useState(captures[0]?.id ?? "");
  const [editId, setEditId] = useState("");
  const [editText, setEditText] = useState("");

  const source = captures.find((c) => c.id === sourceId) ?? captures[0];
  const save = (result: boolean) => {
    setError(result ? "" : "Couldn’t save on this device. Your previous memory is unchanged.");
    return result;
  };

  const nonExplicit = person.memory.filter((m) => m.origin !== "explicit");
  const pendingItems = nonExplicit.filter((m) => !m.stale && m.decision === "pending");
  const confirmedItems = nonExplicit.filter((m) => !m.stale && m.decision === "approved");
  const archivedItems = nonExplicit.filter((m) => m.stale || m.decision === "rejected");

  async function suggest() {
    if (!source || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let parsed: unknown;
      if (isDemo) {
        const quote = "She said she’d like to see it when it’s ready.";
        parsed = source.note.includes(quote)
          ? {
              items: [
                {
                  text: "Ask whether Lena would still like to see the project when it is ready.",
                  quote,
                  category: "reason",
                },
                {
                  text: "You both discussed AI reliability and your project.",
                  quote: "We talked about AI reliability and my project.",
                  category: "interest",
                },
              ],
            }
          : localMemoryProposals(source);
      } else {
        const linkedEvent = source.eventId ? events?.find((ev) => ev.id === source.eventId) : undefined;
        const result = await aiGenerate({
          data: {
            kind: "memory",
            context: JSON.stringify({
              note: source.note,
              person: {
                name: person.name,
                ...(person.role ? { role: person.role } : {}),
                ...(person.company ? { company: person.company } : {}),
              },
              ...(linkedEvent
                ? {
                    event: {
                      name: linkedEvent.name,
                      ...(linkedEvent.topic ? { topic: linkedEvent.topic } : {}),
                    },
                  }
                : {}),
            }),
          },
        });
        if (!result || !result.ok) {
          parsed = localMemoryProposals(source);
        } else {
          parsed = JSON.parse(result.json);
        }
      }

      const proposals = validateMemoryProposal(parsed, source);
      const rev = source.revision ?? 0;
      const freshProposals = proposals.filter(
        (p) => !isDuplicateMemory(person.memory, source.id, rev, p.text, p.category, "inference", p.quote),
      );

      if (!proposals.length) {
        setNotice("No clear inferences from this note, so nothing was guessed. You can add your own context below.");
        return;
      }
      if (!freshProposals.length) {
        setNotice("All suggestions from this note have already been reviewed or dismissed.");
        return;
      }

      let added = 0;
      for (const p of freshProposals) {
        if (!save(actions.addMemory(person.id, source.id, source.note, p.text, p.category, "inference", isDemo, p.quote))) {
          break;
        }
        added += 1;
      }
      if (added > 0) {
        setNotice(`${added} suggestion${added === 1 ? "" : "s"} ready for your review.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t organise this note. You can add your own context below.");
    } finally {
      setBusy(false);
    }
  }

  const renderEditBox = (item: MemoryItem) => (
    <div className="mt-2 space-y-2.5">
      <textarea
        aria-label="Edit memory"
        maxLength={500}
        rows={3}
        value={editText}
        onChange={(e) => setEditText(e.target.value)}
        className="w-full rounded-xl border border-input bg-background p-3 text-base leading-relaxed outline-none focus:border-primary"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          className="min-h-11"
          disabled={!editText.trim()}
          onClick={() => {
            if (save(actions.decideMemory(person.id, item.id, "approved", editText, isDemo))) setEditId("");
          }}
        >
          <Check className="h-4 w-4" />
          Save & confirm
        </Button>
        <Button
          variant="ghost"
          className="min-h-11"
          onClick={() => {
            setEditId("");
            setEditText("");
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );

  return (
    <section className="mt-5 border-t border-border pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">Relationship memory</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            AI organises suggestions from your notes. Nothing becomes a fact until you confirm it.
          </p>
        </div>
      </div>

      {pendingItems.length > 0 && (
        <section aria-label="Suggestions to review" className="mt-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">
              AI suggestions to review ({pendingItems.length})
            </h3>
            <span className="text-xs text-muted-foreground">Needs your approval</span>
          </div>
          <div className="mt-2.5 space-y-2.5">
            {pendingItems.map((item) => (
              <div key={item.id} className="rounded-2xl border border-primary/30 bg-primary/[0.05] p-3.5">
                <p className="text-xs font-semibold text-primary">
                  Suggested · {MEMORY_CATEGORY_LABELS[item.category]}
                </p>
                {editId === item.id ? (
                  renderEditBox(item)
                ) : (
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-snug">{item.text}</p>
                )}
                {item.quote && (
                  <p className="mt-1.5 border-l-2 border-primary/30 pl-2.5 text-xs text-muted-foreground">
                    From your note: “{item.quote}”
                  </p>
                )}
                {editId !== item.id && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button
                      className="min-h-10 px-3"
                      onClick={() => save(actions.decideMemory(person.id, item.id, "approved", item.text, isDemo))}
                    >
                      <Check className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      className="min-h-10 px-3"
                      onClick={() => {
                        setEditId(item.id);
                        setEditText(item.text);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      className="min-h-10 px-3 text-muted-foreground"
                      onClick={() => save(actions.decideMemory(person.id, item.id, "rejected", item.text, isDemo))}
                    >
                      <X className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {source && pendingItems.length === 0 && (
        nonExplicit.some((m) => !m.stale && m.captureId === source.id && m.revision === (source.revision ?? 0)) && captures.length <= 1 ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                className="min-h-9 px-2.5 text-xs font-medium text-primary"
                onClick={() => {
                  setAddingManual(!addingManual);
                  setError("");
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add your own context
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="min-h-9 px-2.5 text-xs text-muted-foreground"
                disabled={busy}
                onClick={() => void suggest()}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {busy ? "Organising note…" : "Organise note"}
              </Button>
            </div>
            {notice && <p role="status" className="text-xs text-primary">{notice}</p>}
          </div>
        ) : (
          <div className="mt-3.5 rounded-2xl border border-border bg-card p-3.5">
            {captures.length > 1 && (
              <label className="mb-2.5 block text-xs font-medium text-muted-foreground">
                Choose note to organise
                <select
                  aria-label="Memory source"
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
                  value={source.id}
                  onChange={(e) => setSourceId(e.target.value)}
                >
                  {captures.map((c) => (
                    <option key={c.id} value={c.id}>
                      {new Date(c.capturedAt).toLocaleDateString()} · {c.note.slice(0, 55)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" className="min-h-10" disabled={busy} onClick={() => void suggest()}>
                <Sparkles className="h-4 w-4 text-primary" />
                {busy ? "Organising note…" : "Organise note"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="min-h-10 text-sm"
                onClick={() => {
                  setAddingManual(!addingManual);
                  setError("");
                }}
              >
                <Plus className="h-4 w-4" />
                Add your own context
              </Button>
            </div>
            {notice && <p role="status" className="mt-2 text-xs text-primary">{notice}</p>}
          </div>
        )
      )}

      {source && pendingItems.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            className="min-h-9 px-2 text-xs font-medium text-primary"
            onClick={() => {
              setAddingManual(!addingManual);
              setError("");
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add your own context
          </Button>
          {notice && <p role="status" className="text-xs text-primary">{notice}</p>}
        </div>
      )}

      {addingManual && source && (
        <form
          className="mt-3.5 space-y-3 rounded-2xl border border-border bg-card p-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (save(actions.addMemory(person.id, source.id, source.note, text, category, "user", isDemo, "", "approved"))) {
              setText("");
              setAddingManual(false);
              setNotice("Saved directly to your confirmed memory.");
            }
          }}
        >
          <label className="block text-sm font-medium">
            What do you want to remember or follow up on?
            <textarea
              aria-label="New relationship context"
              required
              maxLength={500}
              rows={3}
              placeholder="e.g. Interested in fintech regulation, or share my Warsaw product meetup list…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-2 w-full rounded-xl border border-input bg-background p-3 text-base outline-none focus:border-primary"
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Category
            <select
              aria-label="Context type"
              value={category}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "reason" || v === "interest" || v === "commitment") setCategory(v);
              }}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="reason">Reason to follow up</option>
              <option value="interest">Shared interest</option>
              <option value="commitment">Your commitment</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" disabled={!text.trim()}>
              Save to confirmed memory
            </Button>
            <Button type="button" variant="ghost" className="min-h-11" onClick={() => setAddingManual(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <section aria-label="Confirmed memory" className="mt-6">
        <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Confirmed memory ({confirmedItems.length})
        </h3>
        {confirmedItems.length === 0 ? (
          <p className="mt-2.5 text-sm text-muted-foreground">
            Nothing confirmed yet. Tap Organise note above to review AI suggestions, or add your own context.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {confirmedItems.map((item) => (
              <div key={item.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-primary">
                    {MEMORY_CATEGORY_LABELS[item.category]}
                  </p>
                  <span className="text-[11px] text-muted-foreground">
                    {item.origin === "user" ? "Added / edited by you" : "Approved by you"}
                  </span>
                </div>
                {editId === item.id ? (
                  renderEditBox(item)
                ) : (
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed">{item.text}</p>
                )}
                {item.quote && (
                  <p className="mt-2 border-l-2 border-border pl-2.5 text-xs text-muted-foreground">
                    From your note: “{item.quote}”
                  </p>
                )}
                {editId !== item.id && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      className="min-h-10 px-2.5 text-xs"
                      onClick={() => {
                        setEditId(item.id);
                        setEditText(item.text);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      className="min-h-10 px-2.5 text-xs text-muted-foreground"
                      onClick={() => save(actions.decideMemory(person.id, item.id, "rejected", item.text, isDemo))}
                    >
                      Remove
                    </Button>
                  </div>
                )}
                {item.history.length > 0 && (
                  <details className="mt-2 text-xs text-muted-foreground">
                    <summary className="cursor-pointer py-1.5">Edit & decision history</summary>
                    <div className="mt-1 space-y-1 pl-2">
                      {item.history.map((h, i) => (
                        <p key={i} className="break-words">
                          {h.decision} · {h.text}
                        </p>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {archivedItems.length > 0 && (
        <details className="mt-6 border-t border-border pt-3 text-xs text-muted-foreground">
          <summary className="min-h-11 cursor-pointer py-2 font-medium">
            Dismissed & outdated items ({archivedItems.length})
          </summary>
          <div className="mt-2 space-y-3">
            {archivedItems.map((item) => (
              <div key={item.id} className="rounded-xl border border-border/70 bg-muted/30 p-3">
                <p className="font-medium text-muted-foreground">
                  {item.stale
                    ? `Outdated (note was edited) · ${MEMORY_CATEGORY_LABELS[item.category]}`
                    : `Rejected · ${MEMORY_CATEGORY_LABELS[item.category]}`}
                </p>
                <p className="mt-1 break-words text-sm text-muted-foreground">{item.text}</p>
                {!item.stale && item.decision === "rejected" && (
                  <p className="mt-1 text-[11px]">Excluded from follow-ups and won’t reappear automatically.</p>
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </section>
  );
}
