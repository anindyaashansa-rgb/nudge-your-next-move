import { useState } from 'react';
import type { NudgeState, Person } from '@/lib/nudge/types';
import { actions } from '@/lib/nudge/store';
import { Button } from '@/components/ui/button';
export function RelationshipCapture({ state, person, isDemo, onDone }: { state:NudgeState;person:Person;isDemo:boolean;onDone:()=>void }) {
  const [note,setNote]=useState('');const [eventId,setEventId]=useState('');const [error,setError]=useState('');
  return <form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault();if(actions.addInteraction(person.id,note,isDemo,eventId))onDone();else setError('Couldn’t save. Your note is still here.');}}><label className="block text-sm">What do you want to remember?<textarea aria-label="New interaction note" required maxLength={4000} rows={4} value={note} onChange={e=>setNote(e.target.value)} className="mt-2 w-full rounded-lg border border-input bg-card p-3 text-base"/></label><p className="text-xs text-muted-foreground">Keep notes brief. Avoid sensitive or confidential information.</p><select aria-label="Interaction event" value={eventId} onChange={e=>setEventId(e.target.value)} className="min-h-11 w-full rounded-lg border border-input bg-card p-3"><option value="">No event · Optional</option>{state.events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><Button className="min-h-11" disabled={!note.trim()}>Save interaction</Button><Button type="button" variant="ghost" className="ml-2 min-h-11" onClick={onDone}>Cancel</Button>{error&&<p role="alert" className="text-sm text-muted-foreground">{error}</p>}</form>;
}
