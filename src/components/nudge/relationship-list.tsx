import { Link } from '@tanstack/react-router';
import { ChevronRight, Search } from 'lucide-react';
import { useState } from 'react';
import type { NudgeState } from '@/lib/nudge/types';
import { relationshipCaptures } from '@/lib/nudge/relationship-memory';
import { dueFollowUp, localToday } from '@/lib/nudge/relationship-follow-up';
export function RelationshipList({ state }: { state: NudgeState }) {
  const [query, setQuery] = useState('');
  const captures = relationshipCaptures(state);
  const people = [...(state.people ?? [])].filter(p => p.name.toLowerCase().includes(query.toLowerCase())).sort((a,b) => Math.max(0,...captures.filter(x => x.capture.personId === b.id).map(x => x.capture.capturedAt)) - Math.max(0,...captures.filter(x => x.capture.personId === a.id).map(x => x.capture.capturedAt)));
  return <section className="mt-6"><label className="flex items-center gap-3 border-b border-input py-3"><Search aria-hidden className="h-4 w-4 text-muted-foreground" /><input aria-label="Find a person" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a person" className="min-w-0 flex-1 bg-transparent text-base outline-none" /></label>
    {!people.length && <p className="py-8 text-sm text-muted-foreground">{query ? 'No matching people.' : 'No people saved yet. Remember a conversation at an event to start.'}</p>}
    <div className="divide-y divide-border">{people.map(person => { const notes = captures.filter(x => x.capture.personId === person.id).sort((a,b) => b.capture.capturedAt-a.capture.capturedAt); const latest = notes[0]; const pending = person.memory.filter(m => !m.stale && m.decision === 'pending').length;
      return <Link key={person.id} to="/people/$id" params={{ id: person.id }} className="flex min-h-11 items-center gap-3 py-5 focus-visible:outline-2 focus-visible:outline-ring"><div className="min-w-0 flex-1"><h2 className="break-words text-lg font-semibold">{person.name}</h2><p className="mt-1 line-clamp-2 break-words text-sm text-muted-foreground">{latest?.capture.note ?? 'No interactions recorded'}</p><p className="mt-2 text-xs text-muted-foreground">{notes.length} interaction{notes.length !== 1 ? 's' : ''}{latest ? ` · ${new Date(latest.capture.capturedAt).toLocaleDateString()}` : ''}</p>{pending > 0 && <p className="mt-1 text-xs text-primary">{pending} suggestion{pending !== 1 ? 's' : ''} to review</p>}{dueFollowUp(person, localToday()) && <p className="mt-1 text-xs font-medium text-primary">Follow-up due · {person.followUp?.dueDate}</p>}</div><ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" /></Link>;
    })}</div><p className="mt-4 text-xs text-muted-foreground">Saved in this browser · Not synced across devices</p>
  </section>;
}
