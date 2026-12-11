'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Property } from '@/types';

const COMPARE_KEY = 'bhoomi:compare:v1';
const MAX_COMPARE = 4;

interface CompareContextValue {
  items: Property[];
  isCompared: (id: string) => boolean;
  toggleCompare: (property: Property) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextValue>({
  items: [],
  isCompared: () => false,
  toggleCompare: () => {},
  removeCompare: () => {},
  clearCompare: () => {},
});

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Property[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COMPARE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.slice(0, MAX_COMPARE));
      }
    } catch {
      // Ignore storage errors.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(COMPARE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors.
    }
  }, [items, hydrated]);

  function isCompared(id: string) {
    return items.some((p) => p.id === id);
  }

  function toggleCompare(property: Property) {
    setItems((curr) => {
      if (curr.some((p) => p.id === property.id)) {
        return curr.filter((p) => p.id !== property.id);
      }
      if (curr.length >= MAX_COMPARE) {
        return [...curr.slice(1), property];
      }
      return [...curr, property];
    });
  }

  function removeCompare(id: string) {
    setItems((curr) => curr.filter((p) => p.id !== id));
  }

  function clearCompare() {
    setItems([]);
  }

  return (
    <CompareContext.Provider value={{ items, isCompared, toggleCompare, removeCompare, clearCompare }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
