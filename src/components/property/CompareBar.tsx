'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GitCompareArrows } from 'lucide-react';
import { useCompare } from '@/lib/compare/context';
import { MAX_COMPARE } from '@/lib/compare/selection';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/primitives';

export function CompareBar() {
  const { ids, items, clearCompare, pending, replaceCompare, cancelReplace } = useCompare();
  const pathname = usePathname();

  return (
    <>
      {ids.length > 0 && pathname !== '/compare' && (
        <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-1/2 z-30 flex w-[min(94vw,42rem)] -translate-x-1/2 items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-white px-3 py-2 shadow-[var(--shadow-raised)] lg:bottom-5">
          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold sm:text-sm" aria-live="polite">
            <GitCompareArrows size={18} className="shrink-0 text-[var(--action)]" aria-hidden="true" />
            {ids.length} of {MAX_COMPARE} selected
          </div>
          <div className="flex shrink-0 gap-1">
            <Button type="button" variant="quiet" onClick={clearCompare} className="!px-2 text-xs">Clear</Button>
            <Link className="ui-button ui-button-primary !px-3 text-xs" href="/compare">Compare</Link>
          </div>
        </div>
      )}
      {pending && (
        <Dialog title="Replace a comparison property" onClose={cancelReplace}>
          <div className="space-y-3">
            <p>Choose which property to replace with <strong>{pending.title}</strong>.</p>
            {ids.map((id, index) => (
              <Button key={id} type="button" variant="secondary" className="w-full whitespace-normal"
                onClick={() => replaceCompare(id)}>
                {items.find((property) => property.id === id)?.title ?? `Property ${index + 1}`}
              </Button>
            ))}
            <Button type="button" variant="quiet" onClick={cancelReplace}>Cancel</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
