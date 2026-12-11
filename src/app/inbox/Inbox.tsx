'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button, EmptyState } from '@/components/ui/primitives';

type Conversation = { id: string; property_id: string; property_title?: string };
type Message = { id: string; sender_id: string; body: string; created_at: string };
type Notice = { id:string; kind:string; payload:{conversation_id?:string;status?:string}; read_at:string|null };

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path,options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result.data as T;
}

export default function Inbox({ userId, initialThread }: { userId:string; initialThread?:string }) {
  const [threads, setThreads] = useState<Conversation[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [thread, setThread] = useState(initialThread);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const active = threads.find((item) => item.id === thread);
  const activeId = active?.id;

  useEffect(() => {
    const signal = new AbortController();
    Promise.all([request<Conversation[]>('/api/conversations',{signal:signal.signal}),request<Notice[]>('/api/notifications',{signal:signal.signal})])
      .then(([items, activity])=> {
        setThreads(items);
        setNotices(activity);
      }).catch(() => { if (!signal.signal.aborted) setError('Could not load your inbox.'); })
      .finally(() => { if (!signal.signal.aborted) setLoading(false); });
    return () => signal.abort();
  }, []);

  useEffect(() => {
    if (!activeId) return;
    const signal = new AbortController();
    request<Message[]>(`/api/conversations/${activeId}/messages`,{signal:signal.signal})
      .then(setMessages).catch(() => { if (!signal.signal.aborted) setError('Could not load messages.'); });
    return () => signal.abort();
  }, [activeId]);

  async function send(event:FormEvent) {
    event.preventDefault();
    if (!activeId || !draft.trim()) return;
    setBusy(true);
    setError('');
    try {
      const item = await request<Message>(`/api/conversations/${activeId}/messages`,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body:draft}),
      });
      setMessages((current) => [...current,item]);
      setDraft('');
    } catch {
      setError('Could not send your message.');
    } finally { setBusy(false); }
  }

  return <div className="page-shell space-y-5 py-8">
    <h1 className="section-title">Messages</h1>
    {error && <p role="alert">{error}</p>}
    {loading ? <p role="status">Loading inbox…</p> : threads.length === 0 ? (
      <EmptyState title="No conversations" description="Send an inquiry from a listing to start a conversation." />
    ) : <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="ui-card space-y-2 p-4">
        {threads.map((item) => <Button className="w-full" key={item.id} variant={thread===item.id?'primary':'secondary'}
          disabled={busy} onClick={() => {setMessages([]);setThread(item.id);}}>
          {item.property_title || `Listing ${item.property_id.slice(0,8)}`}
        </Button>)}
      </div>
      {active && <div className="ui-card space-y-4 p-4">
        <h2 className="font-semibold">{active.property_title || 'Conversation'}</h2>
        <ol className="space-y-2" aria-live="polite">
          {messages.map((item) => <li key={item.id} className="rounded-xl bg-[var(--sage)] p-3">
            <p className="text-xs font-semibold">{item.sender_id===userId?'You':'Other participant'}</p>
            <p className="whitespace-pre-wrap break-words">{item.body}</p>
          </li>)}
        </ol>
        <form className="space-y-2" onSubmit={send}>
          <label className="block">Message<textarea className="ui-field" value={draft} maxLength={4000} onChange={(event)=>setDraft(event.target.value)} /></label>
          <Button type="submit" disabled={busy || !draft.trim()}>Send message</Button>
        </form>
      </div>}
    </div>}
    {notices.length > 0 && <section className="ui-card space-y-3 p-4">
      <h2 className="font-semibold">Notifications</h2>
      {notices.map((notice) => <div key={notice.id} className="flex flex-wrap items-center justify-between gap-2">
        <span>{notice.kind === 'listing_moderated' ? `Listing status: ${notice.payload.status}` : notice.kind === 'inquiry' ? 'New inquiry' : 'New message'}</span>
        {!notice.read_at && <Button variant="quiet" onClick={async () => {
          try {
            await request('/api/notifications',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:notice.id})});
            setNotices((current)=>current.map((item)=>item.id===notice.id?{...item,read_at:new Date().toISOString()}:item));
          } catch { setError('Could not mark notification as read.'); }
        }}>Mark read</Button>}
      </div>)}
    </section>}
  </div>;
}
