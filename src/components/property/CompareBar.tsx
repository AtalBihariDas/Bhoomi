'use client';

import { useState } from 'react';
import Link from 'next/link';
import { GitCompareArrows, Trash2, X } from 'lucide-react';
import { useCompare } from '@/lib/compare/context';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/primitives';
import { formatArea, formatIndianPrice, formatPricePerSqFt } from '@/lib/formatters';

export function CompareBar() {
  const { items, removeCompare, clearCompare } = useCompare();
  const [open, setOpen] = useState(false);

  if (items.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-16 left-1/2 z-30 flex w-[min(94vw,42rem)] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-white px-4 py-2.5 shadow-[var(--shadow-raised)] lg:bottom-5">
        <div className="flex min-w-0 items-center gap-2 text-xs sm:text-sm">
          <GitCompareArrows size={18} className="shrink-0 text-[var(--action)]" aria-hidden="true" />
          <span className="truncate font-semibold text-[var(--heading)]">
            {items.length} {items.length === 1 ? 'property' : 'properties'} selected to compare
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button type="button" variant="quiet" onClick={clearCompare} className="!min-h-9 !px-2 text-xs">
            Clear
          </Button>
          <Button
            type="button"
            onClick={() => setOpen(true)}
            disabled={items.length < 2}
            className="!min-h-9 !px-3 text-xs"
          >
            Compare ({items.length})
          </Button>
        </div>
      </div>

      {open && (
        <Dialog title="Compare Properties" className="max-w-4xl pt-10" onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[var(--heading)]">Property Comparison</h2>
              <Button type="button" variant="quiet" onClick={clearCompare} className="!min-h-9 !px-2 text-xs">
                <Trash2 size={14} aria-hidden="true" /> Clear all
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="py-2 pr-3 text-xs font-semibold text-[var(--muted)]">Attribute</th>
                    {items.map((prop) => (
                      <th key={prop.id} className="min-w-40 py-2 px-3 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/properties/${prop.id}`}
                            onClick={() => setOpen(false)}
                            className="font-semibold text-[var(--heading)] hover:underline"
                          >
                            {prop.title}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeCompare(prop.id)}
                            aria-label={`Remove ${prop.title}`}
                            className="rounded p-1 text-[var(--muted)] hover:bg-[var(--canvas)]"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-xs sm:text-sm">
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[var(--muted)]">Price</td>
                    {items.map((p) => (
                      <td key={p.id} className="py-2.5 px-3 font-semibold text-[var(--heading)]">
                        {formatIndianPrice(p.price, {
                          perMonth: p.transaction_type === 'rent' || p.transaction_type === 'lease' || p.transaction_type === 'pg',
                        })}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[var(--muted)]">Price / sq.ft</td>
                    {items.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.attributes?.carpet_area ? formatPricePerSqFt(p.price, p.attributes.carpet_area) || '—' : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[var(--muted)]">Location</td>
                    {items.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.location?.locality}, {p.location?.city}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[var(--muted)]">Area</td>
                    {items.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.attributes?.carpet_area ? formatArea(p.attributes.carpet_area, p.attributes.area_unit) : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[var(--muted)]">Config</td>
                    {items.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.attributes?.bedrooms ? `${p.attributes.bedrooms} BHK • ` : ''}
                        {p.attributes?.bathrooms ? `${p.attributes.bathrooms} Bath` : p.property_category.replace('_', ' ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[var(--muted)]">Furnishing</td>
                    {items.map((p) => (
                      <td key={p.id} className="py-2.5 px-3 capitalize">
                        {p.attributes?.furnishing_status?.replace('_', ' ') || '—'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
