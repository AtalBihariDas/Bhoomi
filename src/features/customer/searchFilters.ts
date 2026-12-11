import type { SearchFilterState } from '@/types';

export function parseSearchFilters(params: URLSearchParams): SearchFilterState {
  const page = Number(params.get('page'));
  return {
    query: params.get('query') || undefined,
    city: params.get('city') || undefined,
    state: params.get('state') || undefined,
    locality: params.get('locality') || undefined,
    transaction_type: (params.get('type') || undefined) as SearchFilterState['transaction_type'],
    category: (params.get('category') || undefined) as SearchFilterState['category'],
    min_price: positiveNum(params.get('minPrice')),
    max_price: positiveNum(params.get('maxPrice')),
    max_monthly_rent: positiveNum(params.get('maxMonthlyRent')),
    min_area: positiveNum(params.get('minArea')),
    max_area: positiveNum(params.get('maxArea')),
    max_deposit: nonnegativeNum(params.get('maxDeposit')),
    bedrooms: params.get('bedrooms')?.split(',').map(Number).filter((count) => Number.isSafeInteger(count) && count > 0),
    bathrooms: params.get('bathrooms')?.split(',').map(Number).filter((count) => Number.isSafeInteger(count) && count > 0),
    furnishing: params.get('furnishing')?.split(',') as SearchFilterState['furnishing'],
    seller_type: params.get('sellerType')?.split(',') as SearchFilterState['seller_type'],
    amenities: params.get('amenities')?.split(',').filter(Boolean),
    is_verified_only: params.get('verified') === 'true',
    is_negotiable_only: params.get('negotiable') === 'true',
    is_student_only: params.get('student') === 'true',
    college_lat: finiteCoord(params.get('collegeLat')),
    college_lng: finiteCoord(params.get('collegeLng')),
    max_distance_km: positiveNum(params.get('maxDistanceKm')),
    sort_by: (params.get('sort') || 'newest') as SearchFilterState['sort_by'],
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

function nonnegativeNum(value: string | null) {
  return value?.trim() === '0' ? 0 : positiveNum(value);
}

function positiveNum(value: string | null) {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

function finiteCoord(value: string | null) {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

export function serializeSearchFilters(filters: SearchFilterState): URLSearchParams {
  const params = new URLSearchParams();
  const entries = {
    query: filters.query,
    city: filters.city === 'all' ? undefined : filters.city,
    state: filters.state,
    locality: filters.locality,
    type: filters.transaction_type === 'all' ? undefined : filters.transaction_type,
    category: filters.category === 'all' ? undefined : filters.category,
    minPrice: filters.min_price,
    maxPrice: filters.max_price,
    maxMonthlyRent: filters.max_monthly_rent,
    minArea: filters.min_area,
    maxArea: filters.max_area,
    maxDeposit: filters.max_deposit,
    bedrooms: filters.bedrooms?.join(','),
    bathrooms: filters.bathrooms?.join(','),
    furnishing: filters.furnishing?.join(','),
    sellerType: filters.seller_type?.join(','),
    amenities: filters.amenities?.join(','),
    verified: filters.is_verified_only ? 'true' : undefined,
    negotiable: filters.is_negotiable_only ? 'true' : undefined,
    student: filters.is_student_only ? 'true' : undefined,
    collegeLat: filters.college_lat,
    collegeLng: filters.college_lng,
    maxDistanceKm: filters.max_distance_km,
    sort: filters.sort_by === 'newest' ? undefined : filters.sort_by,
    page: filters.page && filters.page > 1 ? filters.page : undefined,
  };
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }

  return params;
}
