import type { Property } from '@/types';

const RECENT_KEY = 'bhoomi:recent-viewed:v1';

export interface RecentPropertyItem {
  id: string;
  title: string;
  price: number;
  transaction_type: Property['transaction_type'];
  property_category: Property['property_category'];
  city: string;
  locality: string;
  cover_url?: string;
}

export function recordRecentlyViewed(property: Property): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getRecentlyViewed().filter((item) => item.id !== property.id);
    const next: RecentPropertyItem[] = [
      {
        id: property.id,
        title: property.title,
        price: property.price,
        transaction_type: property.transaction_type,
        property_category: property.property_category,
        city: property.location?.city ?? '',
        locality: property.location?.locality ?? '',
        cover_url: property.media?.find((m) => m.is_cover)?.url || property.media?.[0]?.url,
      },
      ...existing,
    ].slice(0, 6);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
}

export function getRecentlyViewed(): RecentPropertyItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function buildRecommendationParams(recent: RecentPropertyItem[]): URLSearchParams {
  const params = new URLSearchParams({ limit: '4', sort: 'relevance' });
  if (recent.length === 0) return params;
  const anchor = recent[0];
  if (anchor.transaction_type) params.set('type', anchor.transaction_type);
  if (anchor.property_category) params.set('category', anchor.property_category);
  if (anchor.city) params.set('city', anchor.city);
  if (anchor.price > 0) {
    params.set('maxPrice', String(Math.round(anchor.price * 1.35)));
  }
  return params;
}
