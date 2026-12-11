import type { Property } from '@/types';

export const MAX_COMPARE = 3;

export function comparisonIds(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.filter(
    (id): id is string => typeof id === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id),
  ).map((id) => id.toLowerCase()))].slice(0, MAX_COMPARE);
}

export function updateComparison(ids: string[], id: string, replace?: string): string[] {
  if (ids.includes(id)) return ids.filter((value) => value !== id);
  if (replace && ids.includes(replace)) return ids.map((value) => value === replace ? id : value);
  return ids.length < MAX_COMPARE ? [...ids, id] : ids;
}

export function comparisonHref(ids: string[]): string {
  return ids.length ? `/compare?ids=${ids.join(',')}` : '/compare';
}

export function priceBasis(property: Property): string {
  return property.transaction_type === 'buy'
    ? `${property.currency}:sale`
    : `${property.currency}:${property.transaction_type}:${property.rental_frequency ?? 'unspecified'}`;
}
