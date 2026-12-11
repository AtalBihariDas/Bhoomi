'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export type AppMode = 'customer' | 'lister';

const STORAGE_KEY = 'bhoomi:mode';
const COOKIE_NAME = 'bhoomi_mode';

function isListerPath(pathname: string): boolean {
  return (
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/my-properties') ||
    pathname.startsWith('/list-property') ||
    pathname.startsWith('/inbox') ||
    pathname.startsWith('/lister')
  );
}

const ModeContext = createContext<{ mode: AppMode; setMode: (next: AppMode) => void }>({
  mode: 'customer',
  setMode: () => {},
});

export function ModeProvider({
  children,
  initialMode = 'customer',
}: {
  children: ReactNode;
  initialMode?: AppMode;
}) {
  const pathname = usePathname();
  const [savedMode, setSavedMode] = useState<AppMode>(initialMode);

  useEffect(() => {
    const derived: AppMode = isListerPath(pathname) ? 'lister' : 'customer';
    if (pathname !== '/auth/login' && !pathname.startsWith('/admin')) {
      try {
        window.localStorage.setItem(STORAGE_KEY, derived);
        document.cookie = `${COOKIE_NAME}=${derived}; path=/; max-age=2592000; SameSite=Lax`;
      } catch {
        // Ignore storage access errors.
      }
    }
  }, [pathname]);

  function setMode(next: AppMode) {
    setSavedMode(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.cookie = `${COOKIE_NAME}=${next}; path=/; max-age=2592000; SameSite=Lax`;
    } catch {
      // Ignore storage access errors.
    }
  }

  const activeMode: AppMode = isListerPath(pathname)
    ? 'lister'
    : pathname.startsWith('/admin') || pathname.startsWith('/auth')
      ? savedMode
      : 'customer';

  return (
    <ModeContext.Provider value={{ mode: activeMode, setMode }}>
      {children}
    </ModeContext.Provider>
  );
}

export function useMode() {
  return useContext(ModeContext);
}
