'use client';

import { useCallback, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Button, EmptyState } from '@/components/ui/primitives';
import { requestApi } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/context';
import { useForegroundRefresh } from '@/lib/client/foreground-refresh';

type Conversation = { id: string; property_id: string; property_title?: string };
type Message = { id: string; sender_id: string; body: string; created_at: string };

function MessageThread({ thread, userId }: { thread: Conversation; userId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const revision = useRef(0);
  const transcript = useRef<HTMLOListElement>(null);
  const followLatest = useRef(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sendError, setSendError] = useState('');
  const endpoint = `/api/conversations/${thread.id}/messages`;

  const refresh = useCallback(async (signal: AbortSignal) => {
    const current = revision.current;
    try {
      const { data } = await requestApi<Message[]>(endpoint, { signal });
      if (signal.aborted || sending.current || current !== revision.current) return;
      setMessages(data);
      setLoadError('');
    } catch {
      if (!signal.aborted) setLoadError('Could not refresh messages.');
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [endpoint]);

  useForegroundRefresh(refresh, 12_000);

  useLayoutEffect(() => {
    const list = transcript.current;
    if (list && followLatest.current) list.scrollTop = list.scrollHeight;
  }, [messages]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (sending.current || !body) return;
    sending.current = true;
    revision.current++;
    setBusy(true);
    setSendError('');
    try {
      const { data } = await requestApi<Message>(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      });
      followLatest.current = true;
      setMessages((current) => current.some(({ id }) => id === data.id) ? current : [...current, data]);
      setDraft('');
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'Could not send your message.');
    } finally {
      revision.current++;
      sending.current = false;
      setBusy(false);
    }
  }

  return <section className="ui-card min-w-0 space-y-4 p-4" aria-label="Conversation">
    <h2 className="font-semibold">{thread.property_title || 'Conversation'}</h2>
    {loadError && <p role="alert">{loadError}</p>}
    {loading && <p role="status">Loading messages…</p>}
    {!loading && !loadError && messages.length === 0 && <p>No messages yet.</p>}
    <ol ref={transcript} onScroll={(event) => {
      const list = event.currentTarget;
      followLatest.current = list.scrollHeight - list.scrollTop - list.clientHeight < 48;
    }} className="max-h-[55vh] space-y-2 overflow-y-auto" aria-live="polite">
      {messages.map((item) => <li key={item.id} className="rounded-xl bg-[var(--sage)] p-3">
        <p className="text-xs font-semibold">{item.sender_id === userId ? 'You' : 'Other participant'}</p>
        <p className="whitespace-pre-wrap break-words">{item.body}</p>
      </li>)}
    </ol>
    <form className="space-y-2" onSubmit={send}>
      <label className="block">
        Message
        <textarea className="ui-field" value={draft} maxLength={4000} readOnly={busy}
          onChange={(event) => setDraft(event.target.value)} />
      </label>
      {sendError && <p role="alert">{sendError}</p>}
      <Button type="submit" disabled={busy || !draft.trim()}>{busy ? 'Sending…' : 'Send message'}</Button>
    </form>
  </section>;
}

export default function Inbox({ userId, initialThread }: { userId: string; initialThread?: string }) {
  const { notices, notificationsError, notificationsLoading, markNotificationRead } = useAuth();
  const [threads, setThreads] = useState<Conversation[]>([]);
  const [thread, setThread] = useState(initialThread);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noticeError, setNoticeError] = useState('');
  const active = threads.find((item) => item.id === thread);

  const refresh = useCallback(async (signal: AbortSignal) => {
    try {
      const { data } = await requestApi<Conversation[]>('/api/conversations', { signal });
      if (signal.aborted) return;
      setThreads(data);
      setError('');
    } catch {
      if (!signal.aborted) setError('Could not refresh conversations.');
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useForegroundRefresh(refresh, 30_000);

  return <div className="page-shell space-y-5 py-8">
    <h1 className="section-title">Messages</h1>
    {error && <p role="alert">{error}</p>}
    {loading && <p role="status">Loading inbox…</p>}
    {!loading && !error && threads.length === 0 && (
      <EmptyState title="No conversations" description="Send an inquiry from a listing to start a conversation." />
    )}
    {threads.length > 0 && <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="ui-card space-y-2 p-4" aria-label="Conversations">
        {threads.map((item) => <Button className="w-full" key={item.id} variant={thread === item.id ? 'primary' : 'secondary'}
          aria-pressed={thread === item.id} onClick={() => setThread(item.id)}>
          {item.property_title || `Listing ${item.property_id.slice(0, 8)}`}
        </Button>)}
      </div>
      {active && <MessageThread key={active.id} thread={active} userId={userId} />}
    </div>}
    {!loading && !error && thread && !active && <p role="status">This conversation is unavailable.</p>}
    <section className="ui-card space-y-3 p-4" aria-labelledby="notifications-heading">
      <h2 className="font-semibold" id="notifications-heading">Notifications</h2>
      {(noticeError || notificationsError) && <p role="alert">{noticeError || notificationsError}</p>}
      {notificationsLoading && <p role="status">Loading notifications…</p>}
      {!notificationsLoading && !notificationsError && !notices.length && <p className="text-sm">No notifications yet.</p>}
      {notices.map((notice) => {
        const target = notice.payload.conversation_id;
        const label = notice.kind === 'listing_moderated'
          ? `Listing status: ${notice.payload.status}`
          : notice.kind === 'inquiry' ? 'New inquiry' : notice.kind === 'message' ? 'New message' : notice.kind.replaceAll('_', ' ');
        return <div key={notice.id} className="flex flex-wrap items-center justify-between gap-2">
          <span>{label}</span>
          <div className="flex gap-2">
            {target && threads.some(({ id }) => id === target) && (
              <Button variant="secondary" onClick={() => setThread(target)}>Open conversation</Button>
            )}
            {!notice.read_at && <Button variant="quiet" onClick={() => {
              setNoticeError('');
              void markNotificationRead(notice.id).catch(() => setNoticeError('Could not mark notification as read.'));
            }}>Mark read</Button>}
          </div>
        </div>;
      })}
    </section>
  </div>;
}
