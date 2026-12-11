'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { UserProfile } from '@/types';

const AuthContext = createContext({
  user: null as UserProfile | null,
  favoriteIds: [] as string[],
  unreadNotifications: 0,
  toggleFavorite: async (_id: string, _saved: boolean) => {},
  refreshNotifications: async () => {},
});

export function AuthProvider({ children, profile }: { children: ReactNode; profile: UserProfile | null }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const userId = profile?.id;

  const refreshNotifications = useCallback(async () => {
    if (!userId) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await fetch('/api/notifications');
      const result = await res.json();
      if (result.success && Array.isArray(result.data)) {
        setUnreadNotifications(result.data.filter((n: { read_at: string | null }) => !n.read_at).length);
      }
    } catch {
      // Ignore transient notification fetch errors.
    }
  }, [userId]);

  useEffect(() => {
    const controller = new AbortController();
    if (userId) {
      fetch('/api/favorites', { signal: controller.signal })
        .then((response) => response.json())
        .then((result) => {
          if (result.success && !controller.signal.aborted) {
            setFavoriteIds(result.data.map((row: { property_id: string }) => row.property_id));
          }
        })
        .catch(() => {});

      fetch('/api/notifications', { signal: controller.signal })
        .then((response) => response.json())
        .then((result) => {
          if (result.success && Array.isArray(result.data) && !controller.signal.aborted) {
            setUnreadNotifications(result.data.filter((n: { read_at: string | null }) => !n.read_at).length);
          }
        })
        .catch(() => {});
    } else {
      setFavoriteIds([]);
      setUnreadNotifications(0);
    }
    return () => controller.abort();
  }, [userId]);

  async function toggleFavorite(id: string, saved: boolean) {
    const response = await fetch('/api/favorites', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ property_id: id, saved }),
    });
    if (!response.ok) throw new Error('Could not update favourites. Try again.');
    setFavoriteIds((current) => (saved ? [...new Set([...current, id])] : current.filter((item) => item !== id)));
  }

  return (
    <AuthContext.Provider value={{ user: profile, favoriteIds, unreadNotifications, toggleFavorite, refreshNotifications }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
