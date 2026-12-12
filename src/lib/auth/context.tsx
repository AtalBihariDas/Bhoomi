'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { requestApi } from '@/lib/api/client';
import { useForegroundRefresh } from '@/lib/client/foreground-refresh';
import type { UserProfile } from '@/types';

export interface MemberNotice {
  id: string;
  kind: string;
  payload: { conversation_id?: string; status?: string };
  read_at: string | null;
}

interface MemberContext {
  user: UserProfile | null;
  favoriteIds: string[];
  pendingFavorites: ReadonlySet<string>;
  favoriteError: string;
  toggleFavorite: (id: string, saved: boolean) => Promise<void>;
  notices: MemberNotice[];
  notificationsError: string;
  notificationsLoading: boolean;
  unreadNotifications: number;
  markNotificationRead: (id: string) => Promise<void>;
}

const AuthContext = createContext<MemberContext | null>(null);

export function AuthProvider({ children, profile }: { children: ReactNode; profile: UserProfile | null }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [pendingFavorites, setPendingFavorites] = useState<ReadonlySet<string>>(new Set());
  const [favoriteError, setFavoriteError] = useState('');
  const favoriteWrites = useRef(new Set<string>());
  const favoriteRevision = useRef(0);
  const favoritesLoaded = useRef(false);
  const [notices, setNotices] = useState<MemberNotice[]>([]);
  const [notificationsError, setNotificationsError] = useState('');
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const noticeWrites = useRef(new Set<string>());
  const noticeRevision = useRef(0);

  const refreshFavorites = useCallback(async (signal?: AbortSignal) => {
    const revision = favoriteRevision.current;
    try {
      const { data } = await requestApi<{ property_id: string }[]>('/api/favorites', { signal });
      if (signal?.aborted || favoriteWrites.current.size || revision !== favoriteRevision.current) return;
      favoritesLoaded.current = true;
      const ids = data.map((row) => row.property_id).sort();
      setFavoriteIds((current) => current.length === ids.length && current.every((id, i) => id === ids[i]) ? current : ids);
    } catch {
      // Retain the last known favourites when the network is unavailable.
    }
  }, []);

  const refreshNotifications = useCallback(async (signal: AbortSignal) => {
    const revision = noticeRevision.current;
    try {
      const { data, unreadCount } = await requestApi<MemberNotice[], { unreadCount?: number }>('/api/notifications', { signal });
      if (signal.aborted || noticeWrites.current.size || revision !== noticeRevision.current) return;
      setNotices(data);
      setUnreadNotifications(unreadCount ?? data.filter((notice) => !notice.read_at).length);
      setNotificationsError('');
    } catch {
      if (!signal.aborted) setNotificationsError('Could not refresh notifications.');
    } finally {
      if (!signal.aborted) setNotificationsLoading(false);
    }
  }, []);

  useForegroundRefresh(refreshFavorites, 60_000, Boolean(profile));
  useForegroundRefresh(refreshNotifications, 30_000, Boolean(profile));

  async function toggleFavorite(id: string, saved: boolean) {
    if (!profile || favoriteWrites.current.has(id)) return;
    setFavoriteError('');
    favoriteWrites.current.add(id);
    favoriteRevision.current++;
    const wasSaved = favoriteIds.includes(id);
    setPendingFavorites(new Set(favoriteWrites.current));

    function apply(value: boolean) {
      setFavoriteIds((current) => value
        ? [...new Set([...current, id])].sort()
        : current.filter((item) => item !== id));
    }

    apply(saved);
    try {
      await requestApi('/api/favorites', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ property_id: id, saved }),
      });
    } catch {
      apply(wasSaved);
      const message = 'Could not update favourites. Try again.';
      setFavoriteError(message);
      throw new Error(message);
    } finally {
      favoriteRevision.current++;
      favoriteWrites.current.delete(id);
      setPendingFavorites(new Set(favoriteWrites.current));
      if (!favoritesLoaded.current && favoriteWrites.current.size === 0 && document.visibilityState === 'visible') {
        void refreshFavorites();
      }
    }
  }

  async function markNotificationRead(id: string) {
    if (!notices.some((notice) => notice.id === id && !notice.read_at) || noticeWrites.current.has(id)) return;
    noticeWrites.current.add(id);
    noticeRevision.current++;
    try {
      await requestApi('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const now = new Date().toISOString();
      setNotices((current) => current.map((notice) => notice.id === id ? { ...notice, read_at: now } : notice));
      setUnreadNotifications((current) => Math.max(0, current - 1));
    } finally {
      noticeRevision.current++;
      noticeWrites.current.delete(id);
    }
  }

  return (
    <AuthContext.Provider value={{
      user: profile, favoriteIds, pendingFavorites, favoriteError, toggleFavorite,
      notices, notificationsError, notificationsLoading, unreadNotifications, markNotificationRead,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is required.');
  return context;
}
