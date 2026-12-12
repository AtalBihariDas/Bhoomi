'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, Heart, Search } from 'lucide-react';
import { requestApi } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/context';
import { PropertyGrid } from '@/components/property/PropertyGrid';
import { Card, EmptyState, ListingSkeleton } from '@/components/ui/primitives';
import type { Property } from '@/types';

interface SavedSearch {
  id: string;
  name: string;
  filters: Record<string, string | number | boolean | undefined>;
  created_at: string;
}

export default function SavedPropertiesPage() {
  const { user, favoriteIds, favoriteError, pendingFavorites } = useAuth();
  const [listingResult, setListingResult] = useState<{ userId: string; items: Property[] } | null>(null);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [listingError, setListingError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [retry, setRetry] = useState(0);
  const userId = user?.id;
  const favoriteKey = favoriteIds.join(',');
  const pending = pendingFavorites.size > 0;
  const loading = Boolean(userId) && !listingError && listingResult?.userId !== userId;
  const visibleProperties = listingResult && listingResult.userId === userId
    ? listingResult.items.filter((property) => favoriteIds.includes(property.id))
    : [];

  useEffect(() => {
    if (!userId || pending) return;
    const controller = new AbortController();
    const { signal } = controller;
    void requestApi<Property[]>('/api/favorites?include=properties', { signal })
      .then(({ data }) => {
        if (!signal.aborted) {
          setListingResult({ userId, items: data });
          setListingError('');
        }
      })
      .catch(() => {
        if (!signal.aborted) setListingError('Could not load saved properties.');
      });
    return () => controller.abort();
  }, [favoriteKey, pending, retry, userId]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const { signal } = controller;
    void requestApi<SavedSearch[]>('/api/saved-searches', { signal })
      .then(({ data }) => {
        if (!signal.aborted) {
          setSavedSearches(data);
          setSearchError('');
        }
      })
      .catch(() => {
        if (!signal.aborted) setSearchError('Could not load saved searches.');
      });
    return () => controller.abort();
  }, [retry, userId]);

  if (!user) {
    return (
      <div className="page-shell py-8">
        <EmptyState
          title="Sign in to view your saved properties"
          description="Save homes, plots, and commercial listings across devices with your Google account."
          action={
            <div className="flex flex-wrap gap-3">
              <Link href="/auth/login?next=%2Fsaved" className="ui-button ui-button-primary">
                Sign in with Google
              </Link>
              <Link href="/properties" className="ui-button ui-button-secondary">
                Explore properties
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="page-shell space-y-10 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title flex items-center gap-2">
            <Heart size={22} className="text-[var(--action)]" aria-hidden="true" />
            Saved Properties
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Your shortlisted properties and saved search filters.
          </p>
        </div>
        <Link href="/properties" className="ui-button ui-button-secondary">
          Explore more <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {(listingError || searchError || favoriteError) && (
        <div className="ui-card space-y-2 p-4 text-sm">
          {[listingError, searchError, favoriteError].filter(Boolean).map((error) => (
            <p key={error} role="alert" className="text-red-700">{error}</p>
          ))}
          {(listingError || searchError) && (
            <button type="button" className="ui-button ui-button-secondary" onClick={() => {
              setListingError('');
              setSearchError('');
              setRetry((current) => current + 1);
            }}>Try again</button>
          )}
        </div>
      )}

      {loading ? (
        <ListingSkeleton />
      ) : listingError && !visibleProperties.length ? null : visibleProperties.length === 0 ? (
        <EmptyState
          title="No saved properties yet"
          description="Tap the heart icon on any property card or detail page to save it here."
          action={
            <Link href="/properties" className="ui-button ui-button-primary">
              Browse listings <ArrowRight size={16} aria-hidden="true" />
            </Link>
          }
        />
      ) : (
        <PropertyGrid properties={visibleProperties} />
      )}

      <section aria-labelledby="saved-searches-heading" className="space-y-4">
        <h2 id="saved-searches-heading" className="section-title flex items-center gap-2 text-lg">
          <Bookmark size={18} className="text-[var(--action)]" aria-hidden="true" />
          Saved Searches
        </h2>
        {searchError && savedSearches.length === 0 ? null : savedSearches.length === 0 ? (
          <Card className="p-5 text-sm text-[var(--muted)]">
            No saved searches yet. Filter listings on Explore to save a search.
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedSearches.map((item) => {
              const params = new URLSearchParams();
              Object.entries(item.filters ?? {}).forEach(([k, v]) => {
                if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
              });
              return (
                <Card key={item.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--heading)]">{item.name}</p>
                    <p className="truncate text-xs text-[var(--muted)]">
                      {Object.entries(item.filters ?? {})
                        .filter(([k]) => k !== 'page' && k !== 'limit')
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' • ') || 'All India'}
                    </p>
                  </div>
                  <Link href={`/properties?${params.toString()}`} className="ui-button ui-button-secondary shrink-0">
                    <Search size={15} aria-hidden="true" /> Open
                  </Link>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
