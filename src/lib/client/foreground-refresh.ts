'use client';

import { useEffect } from 'react';

export function useForegroundRefresh(
  refresh: (signal: AbortSignal) => Promise<void>,
  interval: number,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return;
    let active: AbortController | undefined;

    function stop() {
      active?.abort();
      active = undefined;
    }

    function sync() {
      if (document.visibilityState !== 'visible') {
        stop();
        return;
      }
      if (active) return;
      const request = new AbortController();
      active = request;
      void refresh(request.signal).finally(() => {
        if (active === request) active = undefined;
      });
    }

    sync();
    const timer = window.setInterval(sync, interval);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      stop();
      window.clearInterval(timer);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [enabled, interval, refresh]);
}
