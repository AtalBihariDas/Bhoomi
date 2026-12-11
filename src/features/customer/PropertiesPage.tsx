'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Columns2, List, Map as MapIcon, SlidersHorizontal } from 'lucide-react';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyGrid } from '@/components/property/PropertyGrid';
import { PropertyMap } from '@/features/maps/PropertyMap';
import { FilterSidebar } from '@/components/property/FilterSidebar';
import { Dialog } from '@/components/ui/Dialog';
import { Button, EmptyState, Input, ListingSkeleton, Pagination, Segmented, Select } from '@/components/ui/primitives';
import { parseSearchFilters, serializeSearchFilters } from './searchFilters';
import type { Property, SearchFilterState } from '@/types';

const viewOptions = [
  { value: 'list', label: 'List', icon: <List size={16} aria-hidden="true" /> },
  { value: 'split', label: 'Split', icon: <Columns2 size={16} aria-hidden="true" /> },
  { value: 'map', label: 'Map', icon: <MapIcon size={16} aria-hidden="true" /> },
] as const;

const PAGE_SIZE = 24;

function SearchLocation({ value, onCommit }: { value: string; onCommit: (query: string) => void }) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setDraft(value);
    return () => clearTimeout(timer.current);
  }, [value]);

  return <Input
    label="Search location or keyword"
    value={draft}
    placeholder="City, locality or PIN code"
    onChange={(event) => {
      const next = event.target.value;
      setDraft(next);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => onCommit(next), 180);
    }}
  />;
}

function SearchResults() {
  const query = useSearchParams().toString();
  const filters = parseSearchFilters(new URLSearchParams(query));
  const [view, setView] = useState<(typeof viewOptions)[number]['value']>('list');
  const [filterOpen, setFilterOpen] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);
  const viewportFilter = useRef<{ city: string | undefined; bounds: NonNullable<SearchFilterState['bounds']> } | null>(null);
  const [result, setResult] = useState<{ query: string; properties: Property[]; total: number }>();
  const [failedQuery, setFailedQuery] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const current = parseSearchFilters(new URLSearchParams(query));
    const params = serializeSearchFilters(current);
    const viewport = viewportFilter.current;
    if (viewport && viewport.city === current.city) {
      for (const [name, coordinate] of Object.entries(viewport.bounds)) params.set(name, String(coordinate));
    }
    params.set('limit', String(PAGE_SIZE));
    const delay = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/properties?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Search request failed');
        const { data, total } = await response.json();
        if (!controller.signal.aborted) {
          setFailedQuery(undefined);
          setResult({ query, properties: data, total });
        }
      } catch {
        if (!controller.signal.aborted) setFailedQuery(query);
      }
    }, 120);

    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [query, attempt]);

  function setFilters(next: SearchFilterState) {
    const params = serializeSearchFilters(next).toString();
    window.history.replaceState(null, '', params ? `/properties?${params}` : '/properties');
  }

  function reset() {
    viewportFilter.current = null;
    setFilters({ page: 1, sort_by: 'newest' });
  }

  const properties = result?.query === query ? result.properties : [];
  const total = result?.query === query ? result.total : 0;
  const failed = failedQuery === query;
  const loading = result?.query !== query && !failed;

  const filterPanel = <FilterSidebar filters={filters} onChange={(next) => setFilters({ ...next, page: 1 })} onReset={reset} />;
  const cards = failed ? (
    <EmptyState title="Search is temporarily unavailable" description="Try loading the results again." action={
      <Button variant="secondary" onClick={() => { setFailedQuery(undefined); setAttempt((value) => value + 1); }}>Retry search</Button>
    } />
  ) : loading ? <ListingSkeleton /> : total === 0 ? (
    <EmptyState title="No matching properties" description="Try a different location or broaden your filters." action={
      <Button variant="secondary" onClick={reset}>Reset filters</Button>
    } />
  ) : (
    <div className="space-y-5">
      {view === 'split' ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-1">
          {properties.map((property) => <PropertyCard key={property.id} property={property} isHighlighted={property.id === highlight} onHover={setHighlight} />)}
        </div>
      ) : <PropertyGrid properties={properties} />}
      <Pagination page={filters.page ?? 1} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={(page) => setFilters({ ...filters, page })} />
    </div>
  );

  return (
    <div className="page-shell space-y-5 py-7 sm:py-10">
      <div className="space-y-2">
        <h1 className="section-title">{filters.city ? `Properties in ${filters.city}` : 'Explore properties'}</h1>
        <p className="text-sm" aria-live="polite">{loading ? 'Loading listings…' : failed ? 'Results unavailable' : `${total} ${total === 1 ? 'property' : 'properties'}`}</p>
      </div>

      <div className="ui-card grid items-end gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(9rem,13rem)_auto]">
        <SearchLocation value={filters.query ?? ''} onCommit={(location) => {
          const current = parseSearchFilters(new URLSearchParams(window.location.search));
          setFilters({ ...current, query: location, page: 1 });
        }} />
        <Select label="Sort by" value={filters.sort_by} onChange={(event) => setFilters({ ...filters, sort_by: event.target.value as SearchFilterState['sort_by'], page: 1 })}>
          <option value="newest">Newest</option>
          <option value="price_asc">Lowest price</option>
          <option value="price_desc">Highest price</option>
        </Select>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-1">
          <Button variant="secondary" onClick={() => setFilterOpen(true)} className="xl:hidden"><SlidersHorizontal size={17} aria-hidden="true" /> Filters</Button>
          <Segmented className="flex-1" label="Property result view" options={viewOptions} value={view} onChange={(next) => {
            if (next !== 'split') viewportFilter.current = null;
            setView(next);
          }} />
        </div>
      </div>

      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[15.5rem_minmax(0,1fr)]">
        <aside aria-label="Property filters" className="hidden xl:block">{filterPanel}</aside>
        {filterOpen && <Dialog title="Property filters" variant="drawer" onClose={() => setFilterOpen(false)}>
          <div className="pt-10">{filterPanel}</div>
          <Button className="mt-4 w-full" onClick={() => setFilterOpen(false)}>Show results</Button>
        </Dialog>}
        <div className={`grid min-w-0 gap-5 ${view === 'split' ? 'xl:grid-cols-2' : ''}`}>
          {view !== 'map' && cards}
          {view !== 'list' && (
            <div className="h-[min(68dvh,38rem)] min-h-72 min-w-0">
              <PropertyMap properties={properties} highlightedPropertyId={highlight} onSelectProperty={(property) => setHighlight(property.id)}
                onBoundsChange={view === 'split' ? (bounds) => { viewportFilter.current = { city: filters.city, bounds }; } : undefined}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PropertiesPage() {
  return <Suspense fallback={<div className="page-shell py-8"><ListingSkeleton /></div>}><SearchResults /></Suspense>;
}
