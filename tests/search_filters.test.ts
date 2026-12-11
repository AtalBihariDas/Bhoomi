import { describe, it, expect } from 'vitest';
import { parseSearchFilters, serializeSearchFilters } from '@/features/customer/searchFilters';

describe('property search navigation', () => {
  it('preserves selected filters and the current result page in a shareable URL', () => {
    const filters = {
      query: 'Bandra West',
      transaction_type: 'rent',
      category: 'apartment',
      bedrooms: [2, 3],
      furnishing: ['unfurnished'],
      seller_type: ['owner'],
      is_verified_only: true,
      max_price: 70000,
      sort_by: 'price_asc',
      page: 3,
    } as const;
    const encoded = serializeSearchFilters({ ...filters, bedrooms: [2, 3], furnishing: ['unfurnished'], seller_type: ['owner'] });
    expect(parseSearchFilters(encoded)).toMatchObject(filters);
  });

  it.each(['0', '-1', '2.5', 'NaN', '1e100'])('falls back to the first page for %s', (page) => {
    expect(parseSearchFilters(new URLSearchParams({ page })).page).toBe(1);
  });

  it('omits defaults from the resulting URL', () => {
    expect(serializeSearchFilters({ page: 1, transaction_type: 'all', sort_by: 'newest', bedrooms: [] }).toString()).toBe('');
  });

  it('round-trips Phase 6 area, student, amenity, and distance filters', () => {
    const filters = {
      min_area: 500,
      max_area: 1800,
      bathrooms: [2],
      amenities: ['Wi-Fi', 'Parking'],
      is_negotiable_only: true,
      is_student_only: true,
      max_deposit: 25000,
      college_lat: 19.1334,
      college_lng: 72.9133,
      max_distance_km: 5,
      sort_by: 'area_desc',
    } as const;
    const encoded = serializeSearchFilters({
      ...filters,
      bathrooms: [2],
      amenities: ['Wi-Fi', 'Parking'],
    });
    expect(parseSearchFilters(encoded)).toMatchObject(filters);
  });
});
