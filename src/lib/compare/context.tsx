'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Property } from '@/types';
import { comparisonIds, MAX_COMPARE, updateComparison } from './selection';

const KEY = 'bhoomi:compare:v2';

interface CompareContextValue {
  ids: string[];
  items: Property[];
  isCompared: (id: string) => boolean;
  toggleCompare: (property: Property) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  pending: Property | null;
  replaceCompare: (id: string) => void;
  cancelReplace: () => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export async function fetchComparedProperty(id: string, signal?: AbortSignal): Promise<Property | null> {
  const response = await fetch(`/api/properties/${id}`, { signal });
  if (!response.ok) return null;
  const { data } = await response.json();
  return data?.status === 'published' && data.id === id && (!data.expires_at || Date.parse(data.expires_at) > Date.now()) ? data : null;
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [known, setKnown] = useState<Record<string, Property>>({});
  const [pending, setPending] = useState<Property | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    try {
      const saved = window.localStorage.getItem(KEY);
      const legacy = saved === null ? JSON.parse(window.localStorage.getItem('bhoomi:compare:v1') ?? '[]') : [];
      const restored = comparisonIds(saved === null && Array.isArray(legacy)
        ? legacy.map((item) => item?.id)
        : JSON.parse(saved ?? '[]'));
      setIds((current) => comparisonIds([...current, ...restored]));
      void Promise.allSettled(restored.map((id) => fetchComparedProperty(id, controller.signal))).then((results) => {
        if (controller.signal.aborted) return;
        const properties = results.flatMap((result) => result.status === 'fulfilled' && result.value ? [result.value] : []);
        setKnown((current) => ({ ...Object.fromEntries(properties.map((property) => [property.id, property])), ...current }));
      });
    } catch {
      // Comparison remains usable when local storage is unavailable.
    } finally {
      setHydrated(true);
    }
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(ids));
      window.localStorage.removeItem('bhoomi:compare:v1');
    } catch {
      // Comparison remains usable when local storage is unavailable.
    }
  }, [ids, hydrated]);

  function toggleCompare(property: Property) {
    if (!ids.includes(property.id) && ids.length >= MAX_COMPARE) {
      setPending(property);
      return;
    }
    setKnown((current) => ({ ...current, [property.id]: property }));
    setIds((current) => updateComparison(current, property.id));
  }

  function replaceCompare(id: string) {
    if (!pending) return;
    setKnown((current) => ({ ...current, [pending.id]: pending }));
    setIds((current) => updateComparison(current, pending.id, id));
    setPending(null);
  }

  return (
    <CompareContext.Provider value={{
      ids, items: ids.flatMap((id) => known[id] ? [known[id]] : []),
      isCompared: (id) => ids.includes(id),
      toggleCompare,
      removeCompare: (id) => setIds((current) => current.filter((value) => value !== id)),
      clearCompare: () => setIds([]),
      pending, replaceCompare, cancelReplace: () => setPending(null),
    }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const context = useContext(CompareContext);
  if (!context) throw new Error('Comparison requires CompareProvider');
  return context;
}
