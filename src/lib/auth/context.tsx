'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { UserProfile } from '@/types';

const AuthContext = createContext({
  user: null as UserProfile | null,
  favoriteIds: [] as string[],
  toggleFavorite: async (_id: string, _saved: boolean) => {},
});

export function AuthProvider({ children, profile }: { children: ReactNode; profile: UserProfile | null }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const userId = profile?.id;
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
    }
    return () => controller.abort();
  }, [userId]);

  async function toggleFavorite(id: string, saved: boolean) {
    const response = await fetch('/api/favorites', {
      method: 'PUT', headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ property_id:id, saved }),
    });
    if (!response.ok) throw new Error('Could not update favourites. Try again.');
    setFavoriteIds((current) => saved ? [...new Set([...current,id])] : current.filter((item) => item !== id));
  }

  return <AuthContext.Provider value={{ user:profile, favoriteIds, toggleFavorite }}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
