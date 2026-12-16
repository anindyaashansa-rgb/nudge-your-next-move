import { useState } from 'react';
import type { ConversationCapture, Person } from '@/lib/nudge/types';
import { actions } from '@/lib/nudge/store';
import { aiGenerate } from '@/lib/nudge/ai.functions';
import { validateMemoryProposal } from '@/lib/nudge/relationship-memory';
import { Button } from '@/components/ui/button';
export function RelationshipMemoryReview({ person, captures, isDemo }: { person: Person; captures: ConversationCapture[]; isDemo: boolean }) {
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [text, setText] = useState(''); const [category, setCategory] = useState<'interest'|'commitment'|'reason'>('reason');
  const [sourceId, setSourceId] = useState(captures[0]?.id ?? '');
  const [editId, setEditId] = useState(''); const [editText, setEditText] = useState('');
  const source = captures.find(c => c.id === sourceId) ?? captures[0];
  const save = (result: boolean) => { setError(result ? '' : 'Couldn’t save. Your previous memory is unchanged.'); return result; };
  async function suggest() {
    if (!source || busy) return; setBusy(true); setError('');
    try {
      let parsed: unknown;
      if (isDemo) {
        const quote = 'She said she’d like to see it when it’s ready.';
        parsed = { items: source.note.includes(quote) ? [{ text: 'Ask whether Lena would still like to see the project when it is ready.', quote, category: 'reason' }, { text: 'You may share an interest in AI reliability.', quote: 'We talked about AI reliability and my project.', category: 'interest' }] : [] };
      } else {
        const result = await aiGenerate({ data: { kind: 'memory', context: JSON.stringify({ note: source.note }) } });
        if (!result.ok) throw new Error(result.error); parsed = JSON.parse(result.json);
      }
      const proposals = validateMemoryProposal(parsed, source);
      if (!proposals.length) setError('No clear suggestion from this note. You can add your own context.');
      for (const p of proposals) if (!save(actions.addMemory(person.id, source.id, source.note, p.text, p.category, 'inference', isDemo, p.quote))) break;
    } catch (e) { setError(e instanceof Error ? e.message : 'Couldn’t organise this note. You can add your own context.'); }
    finally { setBusy(false); }
  }
  return <section className="mt-8 border-t border-border pt-6"><h2 className="font-display text-2xl">Relationship memory</h2><p className="mt-2 text-xs text-muted-foreground">Role · Unknown &nbsp; Employer · Unknown</p>
    <div className="mt-4 space-y-4">{person.memory.filter(m => m.origin !== 'explicit').map(item => <div key={item.id} className="border-b border-border pb-4"><p className="text-xs font-medium text-primary">{item.stale ? 'Source changed · Review again from the new note' : item.decision === 'pending' ? `${item.origin === 'inference' ? 'AI suggestion' : 'Your context'} · Pending approval` : `${item.decision === 'approved' ? 'Approved' : 'Rejected'} · ${item.category}`}</p>{editId === item.id ? <textarea aria-label="Edit memory" maxLength={500} value={editText} onChange={e => setEditText(e.target.value)} className="mt-2 w-full rounded-lg border border-input bg-card p-3 text-base" /> : <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">{item.text}</p>}{item.quote && <p className="mt-2 break-words text-xs text-muted-foreground">Source: “{item.quote}”</p>}
      {!item.stale && <div className="mt-3 flex flex-wrap gap-2">{item.decision !== 'approved' && item.decision !== 'rejected' && <Button className="min-h-11" onClick={() => save(actions.decideMemory(person.id,item.id,'approved',item.text,isDemo))}>Approve</Button>}{item.decision !== 'rejected' && <Button variant="outline" className="min-h-11" onClick={() => save(actions.decideMemory(person.id,item.id,'rejected',item.text,isDemo))}>Reject</Button>}<Button variant="ghost" className="min-h-11" onClick={() => { if (editId === item.id) { if (save(actions.decideMemory(person.id,item.id,'pending',editText,isDemo))) setEditId(''); } else { setEditId(item.id); setEditText(item.text); } }}>{editId === item.id ? 'Save as pending' : 'Edit'}</Button></div>}
      {item.history.length > 0 && <details className="mt-2 text-xs text-muted-foreground"><summary className="min-h-11 cursor-pointer py-3">Decision history</summary>{item.history.map((h,i) => <p key={i} className="mb-2 break-words">{h.decision} · {h.text}</p>)}</details>}
    </div>)}</div>
    {source && <><label className="mt-5 block text-sm">Source interaction<select aria-label="Memory source" className="mt-2 min-h-11 w-full rounded-lg border border-input bg-card p-3" value={source.id} onChange={e => setSourceId(e.target.value)}>{captures.map(c => <option key={c.id} value={c.id}>{new Date(c.capturedAt).toLocaleDateString()} · {c.note.slice(0,50)}</option>)}</select></label><Button variant="outline" className="mt-3 min-h-11" disabled={busy} onClick={() => void suggest()}>{busy ? 'Organising…' : isDemo ? 'Show fixed sample suggestions' : 'Suggest with AI'}</Button>{isDemo && <p className="mt-2 text-xs text-muted-foreground">Fixed sample output · Fictional data</p>}
    <form className="mt-5 space-y-3" onSubmit={e => { e.preventDefault(); if (save(actions.addMemory(person.id,source.id,source.note,text,category,'user',isDemo))) setText(''); }}><label className="block text-sm">Add context or a reason to reconnect<textarea aria-label="New relationship context" required maxLength={500} rows={3} value={text} onChange={e => setText(e.target.value)} className="mt-2 w-full rounded-lg border border-input bg-card p-3 text-base" /></label><select aria-label="Context type" value={category} onChange={e => { const v=e.target.value; if (v==='reason'||v==='interest'||v==='commitment') setCategory(v); }} className="min-h-11 w-full rounded-lg border border-input bg-card p-3"><option value="reason">Reason to reconnect</option><option value="interest">Shared interest</option><option value="commitment">My commitment</option></select><Button variant="outline" className="min-h-11" disabled={!text.trim()}>Add for review</Button></form></>}
    {error && <p role="alert" className="mt-3 text-sm text-muted-foreground">{error}</p>}
  </section>;
}
