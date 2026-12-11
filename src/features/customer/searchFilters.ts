import type { SearchFilterState } from '@/types';

export function parseSearchFilters(params: URLSearchParams): SearchFilterState {
  const page = Number(params.get('page'));
  return {
    query: params.get('query') || undefined,
    city: params.get('city') || undefined,
    transaction_type: (params.get('type') || undefined) as SearchFilterState['transaction_type'],
    category: (params.get('category') || undefined) as SearchFilterState['category'],
    min_price: positivePrice(params.get('minPrice')),
    max_price: positivePrice(params.get('maxPrice')),
    bedrooms: params.get('bedrooms')?.split(',').map(Number).filter((count) => Number.isSafeInteger(count) && count > 0),
    furnishing: params.get('furnishing')?.split(',') as SearchFilterState['furnishing'],
    seller_type: params.get('sellerType')?.split(',') as SearchFilterState['seller_type'],
    is_verified_only: params.get('verified') === 'true',
    sort_by: (params.get('sort') || 'newest') as SearchFilterState['sort_by'],
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

function positivePrice(value: string | null) {
  const price = Number(value);
  return Number.isFinite(price) && price > 0 ? price : undefined;
}

export function serializeSearchFilters(filters: SearchFilterState): URLSearchParams {
  const params = new URLSearchParams();
  const entries = {
    query: filters.query,
    city: filters.city === 'all' ? undefined : filters.city,
    type: filters.transaction_type === 'all' ? undefined : filters.transaction_type,
    category: filters.category === 'all' ? undefined : filters.category,
    minPrice: filters.min_price,
    maxPrice: filters.max_price,
    bedrooms: filters.bedrooms?.join(','),
    furnishing: filters.furnishing?.join(','),
    sellerType: filters.seller_type?.join(','),
    verified: filters.is_verified_only ? 'true' : undefined,
    sort: filters.sort_by === 'newest' ? undefined : filters.sort_by,
    page: filters.page && filters.page > 1 ? filters.page : undefined,
  };
  for (const [key, value] of Object.entries(entries)) {
    if (value) params.set(key, String(value));
  }

  return params;
}
