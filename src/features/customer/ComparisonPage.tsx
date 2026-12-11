'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { formatArea, formatIndianPrice, formatListingPrice, formatPricePerSqFt, listingRateSuffix } from '@/lib/formatters';
import { fetchComparison, useCompare } from '@/lib/compare/context';
import { comparisonHref, comparisonIds, priceBasis } from '@/lib/compare/selection';
import { PropertyMap } from '@/features/maps/PropertyMap';
import { propertyAreaSqFt } from '@/features/calculators/area';
import type { Property } from '@/types';

function location(property: Property) {
  return [property.location?.locality, property.location?.city, property.location?.state].filter(Boolean).join(', ');
}

function areaLabel(property: Property) {
  const area = property.attributes;
  return area && `${formatArea(area.carpet_area, area.area_unit)}${area.measurement_type ? ` · ${area.measurement_type.replaceAll('_', ' ')}` : ''}`;
}

const rows = [
  { label: 'Price', read: (p: Property) => `${formatListingPrice(p)} · ${p.transaction_type === 'buy' ? 'sale' : p.transaction_type}`, basis: true, key: (p: Property) => p.price },
  { label: 'Area', read: areaLabel, key: (p: Property) => {
    const sqm = propertyAreaSqFt(p.attributes);
    return sqm ? `${Math.round(sqm * 100)}:${p.attributes?.measurement_type ?? ''}` : null;
  } },
  { label: 'Price per sq ft', read: (p: Property) => {
    const sqft = propertyAreaSqFt(p.attributes);
    const price = sqft && p.currency === 'INR' ? formatPricePerSqFt(p.price, sqft) : null;
    return price ? price + listingRateSuffix(p) : null;
  }, basis: true, key: (p: Property) => {
    const sqft = propertyAreaSqFt(p.attributes);
    return sqft ? Math.round(p.price / sqft) : null;
  } },
  { label: 'Bedrooms', read: (p: Property) => p.attributes?.bedrooms },
  { label: 'Bathrooms', read: (p: Property) => p.attributes?.bathrooms },
  { label: 'Furnishing', read: (p: Property) => p.attributes?.furnishing_status?.replaceAll('_', ' ') },
  { label: 'Amenities', read: (p: Property) => p.attributes?.amenities?.slice().sort().join(', ') },
  { label: 'Location', read: location },
  { label: 'Security deposit', read: (p: Property) => p.security_deposit == null ? null : formatIndianPrice(p.security_deposit) },
  { label: 'Monthly maintenance', read: (p: Property) => p.maintenance_charge == null ? null : formatIndianPrice(p.maintenance_charge) },
];

function ComparisonMap({ properties }: { properties: Property[] }) {
  const viewport = useRef<{ center: [number, number]; zoom: number } | null>(null);
  return <PropertyMap properties={properties} viewport={viewport} highlightedPropertyId={null} nearby={null} className="h-80" />;
}

export function ComparisonPage({ sharedIds }: { sharedIds?: string }) {
  const router = useRouter();
  const selection = useCompare();
  const [shared, setShared] = useState<Property[] | null>(null);
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const isShared = sharedIds !== undefined;
  const ids = isShared ? comparisonIds(sharedIds.split(',')) : selection.ids;
  const properties = isShared ? shared ?? [] : selection.items;
  const lookup = ids.join(',');
  const [attempt, setAttempt] = useState(0);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!isShared) return;
    const controller = new AbortController();
    const ids = comparisonIds(lookup.split(','));
    void fetchComparison(ids, controller.signal).then((available) => {
      if (controller.signal.aborted) return;
      setShared(available);
      setUnavailable(available.length !== ids.length);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setShared([]);
      setUnavailable(true);
    });
    return () => controller.abort();
  }, [isShared, lookup, attempt]);

  const mixedBasis = new Set(properties.map(priceBasis)).size > 1;
  const knownBasis = properties.every((p) => p.transaction_type === 'buy' || p.rental_frequency);
  function remove(id: string) {
    setShareStatus('');
    if (isShared) router.replace(ids.length === 1 ? '/compare?ids=' : comparisonHref(ids.filter((value) => value !== id)));
    else selection.removeCompare(id);
  }

  async function copyLink() {
    const url = new URL(comparisonHref(ids), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setShareStatus('Comparison link copied.');
    } catch {
      setShareStatus(url);
    }
  }

  const mapped = properties.flatMap((property) => {
    const location = property.location;
    if (!location) return [];
    const latitude = location.approx_latitude;
    const longitude = location.approx_longitude;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
    return [{ ...property, location: { ...location, latitude, longitude } }];
  });

  return (
    <main className="page-shell space-y-5 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="section-title">Compare properties</h1><p className="mt-1 text-sm">Review up to three listings side by side.</p></div>
        <Link className="ui-button ui-button-secondary" href="/properties">Explore properties</Link>
      </div>
      {isShared && shared === null && <p role="status">Loading shared properties…</p>}
      {((isShared && unavailable) || (!isShared && ids.length > properties.length)) && (
        <p className="text-sm" role="status">
          {isShared ? 'Some shared listings could not be loaded. They may no longer be available.' : 'Some selections are still loading or unavailable.'}{' '}
          {isShared && <button type="button" className="underline" onClick={() => { setShared(null); setAttempt((n) => n + 1); }}>Retry</button>}
        </p>
      )}
      {!isShared && ids.filter((id) => !properties.some((property) => property.id === id)).map((id) =>
        <Button type="button" key={id} variant="quiet" onClick={() => remove(id)}>Remove selection {ids.indexOf(id) + 1}</Button>
      )}
      {properties.length === 0 && (!isShared || shared !== null) && <Card className="p-5">Add properties from Explore or a listing’s detail page to build your comparison.</Card>}
      {ids.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={differencesOnly} disabled={properties.length < 2}
              onChange={(event) => setDifferencesOnly(event.target.checked)} /> Show differences only
          </label>
          <Button type="button" variant="secondary" onClick={copyLink}>Copy share link</Button>
          <Button type="button" variant="quiet" onClick={() => isShared ? router.replace('/compare?ids=') : selection.clearCompare()}>Clear all</Button>
        </div>
      )}
      {shareStatus && <p role="status" className="break-all text-sm">{shareStatus}</p>}
      {properties.length > 1 && (!knownBasis || mixedBasis) && <p className="rounded-xl bg-[var(--sand)] p-3 text-sm">Price comparisons require the same transaction type, currency and billing period.</p>}
      {properties.length > 0 && (
        <Card className="overflow-hidden">
          <div tabIndex={0} role="region" aria-label="Property comparison table, scroll horizontally on small screens" className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[var(--canvas)]">
                  <th scope="col" className="sticky left-0 z-10 bg-[var(--canvas)] p-3">Attribute</th>
                  {properties.map((p) => (
                    <th key={p.id} scope="col" className="min-w-36 p-3 align-top sm:min-w-48">
                      <Link href={`/properties/${p.id}`} className="break-words font-semibold underline">{p.title}</Link>
                      <button type="button" className="ml-1 inline-grid min-h-10 min-w-10 place-items-center rounded-xl hover:bg-white"
                        aria-label={`Remove ${p.title}`} onClick={() => remove(p.id)}>
                        <X size={16} aria-hidden="true" />
                      </button>
                      {p.transaction_type === 'buy' && <Link href={`/tools?tool=emi&price=${p.price}`} className="block text-xs font-medium text-[var(--action)] underline">Calculate EMI</Link>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const values = properties.map((property) => row.read(property));
                  const comparable = !row.basis || (!mixedBasis && knownBasis);
                  const comparableValues = (row.key ? properties.map((property) => row.key?.(property)) : values).filter((value) => value != null && value !== '');
                  const differs = comparable && new Set(comparableValues).size > 1;
                  if (differencesOnly && properties.length > 1 && !differs) return null;
                  return (
                    <tr key={row.label} className={`border-t border-[var(--border)] ${differs ? 'bg-[var(--sage)]' : 'bg-white'}`}>
                      <th scope="row" className={`sticky left-0 z-10 min-w-28 p-3 font-medium ${differs ? 'bg-[var(--sage)]' : 'bg-white'}`}>
                        {row.label}{differs && <span className="sr-only"> (differs)</span>}
                      </th>
                      {values.map((value, index) => <td key={properties[index].id} className="p-3 align-top">{value === '' ? '—' : value ?? '—'}</td>)}
                    </tr>
                  );
                })}
                {differencesOnly && properties.length > 1 && <tr><td colSpan={properties.length + 1} className="p-3 text-xs">Only differences between reported, comparable values are shown.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {mapped.length > 0 && <section className="space-y-2"><h2 className="text-lg font-semibold">Listing locations</h2>
        <p className="text-sm">Markers use the public, approximate location for each listing.</p>
        <ComparisonMap key={mapped.map((p) => p.id).join(',')} properties={mapped} />
      </section>}
    </main>
  );
}
