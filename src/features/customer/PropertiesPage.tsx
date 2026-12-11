'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Bookmark, Columns2, List, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import { useAuth } from '@/lib/auth/context';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyGrid } from '@/components/property/PropertyGrid';
import { PropertyMap } from '@/features/maps/PropertyMap';
import { FilterSidebar } from '@/components/property/FilterSidebar';
import { Dialog } from '@/components/ui/Dialog';
import { Button, EmptyState, Input, ListingSkeleton, Segmented, Select } from '@/components/ui/primitives';
import { parseSearchFilters, serializeSearchFilters } from './searchFilters';
import type { Property, PropertyCategory, SearchFilterState, TransactionType } from '@/types';

const viewOptions = [
  { value: 'list', label: 'List', icon: <List size={16} aria-hidden="true" /> },
  { value: 'split', label: 'Split', icon: <Columns2 size={16} aria-hidden="true" /> },
  { value: 'map', label: 'Map', icon: <MapIcon size={16} aria-hidden="true" /> },
] as const;

const PAGE_SIZE = 12;

function SearchLocation({ value, onCommit }: { value: string; onCommit: (query: string) => void }) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setDraft(value);
    return () => clearTimeout(timer.current);
  }, [value]);

  return (
    <Input
      label="Search location, title or keyword"
      value={draft}
      placeholder="Title, state, city, locality or PIN"
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => onCommit(next), 220);
      }}
    />
  );
}

function SearchResults() {
  const { user } = useAuth();
  const router = useRouter();
  const query = useSearchParams().toString();
  const filters = parseSearchFilters(new URLSearchParams(query));
  const [view, setView] = useState<(typeof viewOptions)[number]['value']>('list');
  const [filterOpen, setFilterOpen] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [loadedCount, setLoadedCount] = useState(PAGE_SIZE);
  const [savingSearch, setSavingSearch] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const viewport = useRef<{ center: [number, number]; zoom: number } | null>(null);
  const [area, setArea] = useState<{ city: string | undefined; bounds: NonNullable<SearchFilterState['bounds']> } | null>(null);
  const [nearby, setNearby] = useState<{ coordinates: [number, number]; radius: number } | null>(null);
  const [result, setResult] = useState<{ query: string; properties: Property[]; total: number }>();
  const [failedQuery, setFailedQuery] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  const fetchKey = JSON.stringify([query, loadedCount, area, nearby]);

  useEffect(() => {
    const controller = new AbortController();
    const current = parseSearchFilters(new URLSearchParams(query));
    const params = serializeSearchFilters(current);
    if (area && area.city === current.city) {
      for (const [name, coordinate] of Object.entries(area.bounds)) params.set(name, String(coordinate));
    }
    if (nearby) {
      params.set('nearLat', String(nearby.coordinates[0]));
      params.set('nearLng', String(nearby.coordinates[1]));
      params.set('nearRadiusKm', String(nearby.radius));
    }
    params.set('limit', String(loadedCount));
    params.set('page', '1');
    const delay = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/properties?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Search request failed');
        const { data, total } = await response.json();
        if (!controller.signal.aborted) {
          setFailedQuery(undefined);
          setResult({ query: fetchKey, properties: data, total });
        }
      } catch {
        if (!controller.signal.aborted) setFailedQuery(fetchKey);
      }
    }, 120);

    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [query, loadedCount, fetchKey, attempt, area, nearby]);

  function setFilters(next: SearchFilterState) {
    setLoadedCount(PAGE_SIZE);
    const params = serializeSearchFilters({ ...next, page: 1 }).toString();
    window.history.replaceState(null, '', params ? `/properties?${params}` : '/properties');
  }

  function reset() {
    setArea(null);
    setNearby(null);
    setLoadedCount(PAGE_SIZE);
    setFilters({ page: 1, sort_by: 'newest' });
  }

  async function saveCurrentSearch() {
    if (!user) {
      router.push(`/auth/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    setSavingSearch(true);
    setSaveNotice('');
    try {
      const label = filters.city || filters.query || filters.category || 'Custom Search';
      const res = await fetch('/api/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(label).slice(0, 80),
          filters: Object.fromEntries(serializeSearchFilters(filters)),
        }),
      });
      if (!res.ok) throw new Error('Could not save search');
      setSaveNotice('Search saved');
    } catch {
      setSaveNotice('Could not save search');
    } finally {
      setSavingSearch(false);
    }
  }

  // Build active filter chips
  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.query) chips.push({ key: 'query', label: `Search: ${filters.query}`, clear: () => setFilters({ ...filters, query: undefined }) });
  if (filters.city) chips.push({ key: 'city', label: `City: ${filters.city}`, clear: () => setFilters({ ...filters, city: undefined }) });
  if (filters.transaction_type && filters.transaction_type !== 'all') {
    chips.push({ key: 'type', label: `Purpose: ${filters.transaction_type.toUpperCase()}`, clear: () => setFilters({ ...filters, transaction_type: undefined }) });
  }
  if (filters.category && filters.category !== 'all') {
    chips.push({ key: 'category', label: `Type: ${filters.category.replace('_', ' ')}`, clear: () => setFilters({ ...filters, category: undefined }) });
  }
  if (filters.max_price) chips.push({ key: 'maxPrice', label: `Max ₹${filters.max_price.toLocaleString('en-IN')}`, clear: () => setFilters({ ...filters, max_price: undefined }) });
  if (filters.max_monthly_rent !== undefined) chips.push({ key: 'maxMonthlyRent', label: `Max rent ₹${filters.max_monthly_rent.toLocaleString('en-IN')} / month`, clear: () => setFilters({ ...filters, max_monthly_rent: undefined }) });
  if (filters.max_deposit !== undefined) chips.push({ key: 'maxDeposit', label: `Max deposit ₹${filters.max_deposit.toLocaleString('en-IN')}`, clear: () => setFilters({ ...filters, max_deposit: undefined }) });
  if (filters.min_area || filters.max_area) {
    chips.push({ key: 'area', label: `Area: ${filters.min_area ?? 0}–${filters.max_area ?? '∞'} sq.ft`, clear: () => setFilters({ ...filters, min_area: undefined, max_area: undefined }) });
  }
  if (filters.bedrooms?.length) chips.push({ key: 'bhk', label: `${filters.bedrooms.join(',')} BHK`, clear: () => setFilters({ ...filters, bedrooms: undefined }) });
  if (filters.bathrooms?.length) chips.push({ key: 'bath', label: `${filters.bathrooms.join(',')}+ Bath`, clear: () => setFilters({ ...filters, bathrooms: undefined }) });
  if (filters.furnishing?.length) chips.push({ key: 'furn', label: filters.furnishing.join(', ').replaceAll('_', ' '), clear: () => setFilters({ ...filters, furnishing: undefined }) });
  if (filters.amenities?.length) chips.push({ key: 'amen', label: filters.amenities.join(', '), clear: () => setFilters({ ...filters, amenities: undefined }) });
  if (filters.seller_type?.length) chips.push({ key: 'seller', label: `By: ${filters.seller_type.join(', ')}`, clear: () => setFilters({ ...filters, seller_type: undefined }) });
  if (filters.is_negotiable_only) chips.push({ key: 'neg', label: 'Negotiable', clear: () => setFilters({ ...filters, is_negotiable_only: false }) });
  if (filters.is_verified_only) chips.push({ key: 'ver', label: 'Verified', clear: () => setFilters({ ...filters, is_verified_only: false }) });
  if (filters.is_student_only) chips.push({ key: 'stu', label: 'Student Stay', clear: () => setFilters({ ...filters, is_student_only: false }) });
  if (filters.college_lat !== undefined) {
    chips.push({
      key: 'dist',
      label: `Within ${filters.max_distance_km ?? 5} km (straight-line)`,
      clear: () => setFilters({ ...filters, college_lat: undefined, college_lng: undefined, max_distance_km: undefined }),
    });
  }

  if (area && area.city === filters.city) chips.push({ key: 'area-map', label: 'Map area', clear: () => setArea(null) });
  if (nearby) chips.push({ key: 'near-map', label: `Near me: ${nearby.radius} km (approx.)`, clear: () => setNearby(null) });

  const properties = result?.query === fetchKey ? result.properties : [];
  const total = result?.query === fetchKey ? result.total : 0;
  const failed = failedQuery === fetchKey;
  const loading = result?.query !== fetchKey && !failed;
  const hasMore = properties.length < total && loadedCount < 100;

  const filterPanel = (
    <FilterSidebar
      filters={filters}
      onChange={(next) => setFilters({ ...next, page: 1 })}
      onReset={reset}
    />
  );

  const cards = failed ? (
    <EmptyState
      title="Search is temporarily unavailable"
      description="Try loading the results again."
      action={
        <Button
          variant="secondary"
          onClick={() => {
            setFailedQuery(undefined);
            setAttempt((value) => value + 1);
          }}
        >
          Retry search
        </Button>
      }
    />
  ) : loading ? (
    <ListingSkeleton />
  ) : total === 0 ? (
    <EmptyState
      title="No matching properties"
      description="Try a different location or broaden your filters."
      action={
        <Button variant="secondary" onClick={reset}>
          Clear all filters
        </Button>
      }
    />
  ) : (
    <div className="space-y-5">
      {view === 'split' ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-1">
          {properties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              isHighlighted={property.id === highlight}
              onHover={setHighlight}
            />
          ))}
        </div>
      ) : (
        <PropertyGrid properties={properties} />
      )}
      {hasMore && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <p className="text-xs text-[var(--muted)]">
            Showing {properties.length} of {total} properties
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setLoadedCount((current) => Math.min(100, current + PAGE_SIZE))}
          >
            Load more properties
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="page-shell space-y-5 py-7 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">
            {filters.city ? `Properties in ${filters.city}` : 'Explore properties'}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]" aria-live="polite">
            {loading
              ? 'Loading listings…'
              : failed
                ? 'Results unavailable'
                : `${total} matching ${total === 1 ? 'property' : 'properties'}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {saveNotice && <span className="text-xs font-medium text-[var(--action)]">{saveNotice}</span>}
          <Button type="button" variant="secondary" disabled={savingSearch} onClick={saveCurrentSearch}>
            <Bookmark size={15} aria-hidden="true" /> Save search
          </Button>
        </div>
      </div>

      {/* Primary Filters Bar */}
      <div className="ui-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[1.4fr_0.9fr_0.9fr_0.9fr_0.9fr_auto] items-end">
        <SearchLocation
          value={filters.query ?? ''}
          onCommit={(location) => {
            const current = parseSearchFilters(new URLSearchParams(window.location.search));
            setFilters({ ...current, query: location || undefined, page: 1 });
          }}
        />
        <Select
          label="Buy or Rent"
          value={filters.transaction_type ?? 'all'}
          onChange={(e) =>
            setFilters({
              ...filters,
              transaction_type: e.target.value === 'all' ? undefined : (e.target.value as TransactionType),
            })
          }
        >
          <option value="all">Buy / Rent / PG</option>
          <option value="buy">Buy</option>
          <option value="rent">Rent</option>
          <option value="lease">Lease</option>
          <option value="pg">PG / Student</option>
        </Select>
        <Select
          label="Property type"
          value={filters.category ?? 'all'}
          onChange={(e) =>
            setFilters({
              ...filters,
              category: e.target.value === 'all' ? undefined : (e.target.value as PropertyCategory),
            })
          }
        >
          <option value="all">All types</option>
          <option value="apartment">Apartment</option>
          <option value="villa">Villa</option>
          <option value="builder_floor">Independent House / Floor</option>
          <option value="plot_land">Plot / Land</option>
          <option value="commercial_office">Office</option>
          <option value="commercial_shop">Shop</option>
          <option value="studio">PG / Studio</option>
        </Select>
        <Select
          label="Max Budget"
          value={String(filters.max_price ?? '')}
          onChange={(e) =>
            setFilters({ ...filters, max_price: e.target.value ? Number(e.target.value) : undefined })
          }
        >
          <option value="">Any budget</option>
          <option value="25000">₹25,000 / mo</option>
          <option value="50000">₹50,000 / mo</option>
          <option value="5000000">₹50 lakh</option>
          <option value="10000000">₹1 crore</option>
          <option value="20000000">₹2 crore</option>
          <option value="50000000">₹5 crore</option>
        </Select>
        <Select
          label="Sort by"
          value={filters.sort_by ?? 'newest'}
          onChange={(event) =>
            setFilters({ ...filters, sort_by: event.target.value as SearchFilterState['sort_by'] })
          }
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Lowest price</option>
          <option value="price_desc">Highest price</option>
          <option value="area_desc">Largest area</option>
          <option value="relevance">Relevance</option>
        </Select>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" onClick={() => setFilterOpen(true)}>
            <SlidersHorizontal size={16} aria-hidden="true" /> More Filters
          </Button>
          <Segmented
            label="Property result view"
            options={viewOptions}
            value={view}
            onChange={(next) => {
              setView(next);
            }}
          />
        </div>
      </div>

      {/* Active Filter Chips */}
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--sage)] px-3 py-1 text-xs font-semibold text-[var(--action)] hover:bg-[var(--mint)]"
            >
              <span>{chip.label}</span>
              <X size={13} aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={reset}
            className="px-2 py-1 text-xs font-semibold text-[var(--muted)] underline hover:text-[var(--heading)]"
          >
            Clear All
          </button>
        </div>
      )}

      {filterOpen && (
        <Dialog title="More Filters" variant="drawer" onClose={() => setFilterOpen(false)}>
          <div className="pt-8">{filterPanel}</div>
          <Button className="mt-4 w-full" onClick={() => setFilterOpen(false)}>
            Show {total} results
          </Button>
        </Dialog>
      )}

      <div className={`grid min-w-0 gap-5 ${view === 'split' ? 'xl:grid-cols-2' : ''}`}>
        {view !== 'map' && cards}
        {view !== 'list' && (
          <div className={`${view === 'map' ? 'h-[72dvh] min-h-80' : 'h-[min(68dvh,38rem)] min-h-72'} min-w-0`}>
            <PropertyMap
              properties={properties}
              highlightedPropertyId={highlight}
              onSelectProperty={(property) => setHighlight(property.id)}
              viewport={viewport}
              nearby={nearby}
              onNearbyChange={(next) => {
                setArea(null);
                setLoadedCount(PAGE_SIZE);
                setNearby(next);
              }}
              onBoundsChange={(bounds) => {
                setLoadedCount(PAGE_SIZE);
                setArea({ city: filters.city, bounds });
              }}
            />
          </div>
        )}
      </div>
      {view === 'map' && hasMore && !loading && (
        <Button variant="secondary" onClick={() => setLoadedCount((current) => Math.min(100, current + PAGE_SIZE))}>
          Load more properties
        </Button>
      )}
    </div>
  );
}

export default function PropertiesPage() {
  return (
    <Suspense
      fallback={
        <div className="page-shell py-8">
          <ListingSkeleton />
        </div>
      }
    >
      <SearchResults />
    </Suspense>
  );
}
