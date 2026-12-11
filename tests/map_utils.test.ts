import { describe, expect, it } from 'vitest';
import {
  clusterPropertiesByGrid,
  externalDirectionsUrl,
  formatMarkerPrice,
  haversineDistanceKm,
  mapViewportBounds,
} from '@/features/maps/mapUtils';
import type { Property } from '@/types';

function makeProp(id: string, lat: number, lng: number, price: number): Property {
  return {
    id,
    title: `Property ${id}`,
    slug: id,
    description: 'Test',
    transaction_type: 'buy',
    property_category: 'apartment',
    seller_type: 'owner',
    price,
    currency: 'INR',
    is_negotiable: true,
    status: 'published',
    is_featured: false,
    is_verified: false,
    views_count: 0,
    created_at: '',
    updated_at: '',
    location: {
      id: `loc-${id}`,
      property_id: id,
      state: 'Karnataka',
      city: 'Bengaluru',
      locality: 'Indiranagar',
      pin_code: '560038',
      address_line: '',
      latitude: lat,
      longitude: lng,
      approx_latitude: lat,
      approx_longitude: lng,
      hide_exact_address: true,
    },
  };
}

describe('Leaflet map utilities', () => {
  it('computes Haversine straight-line distance accurately', () => {
    const dist = haversineDistanceKm(12.9716, 77.5946, 12.9784, 77.6408);
    expect(dist).toBeGreaterThan(4.5);
    expect(dist).toBeLessThan(5.5);
  });

  it('formats compact marker prices cleanly', () => {
    expect(formatMarkerPrice(8500000)).toBe('₹85 L');
    expect(formatMarkerPrice(12500000)).toBe('₹1.25 Cr');
    expect(formatMarkerPrice(35000)).toBe('₹35K');
  });

  it('clusters nearby properties at low zoom and expands at high zoom', () => {
    const props = [
      makeProp('1', 12.9716, 77.5946, 5000000),
      makeProp('2', 12.975, 77.596, 6500000),
    ];
    const clustered = clusterPropertiesByGrid(props, 8);
    expect(clustered.length).toBe(1);
    expect(clustered[0].properties.length).toBe(2);

    const expanded = clusterPropertiesByGrid(props, 15);
    expect(expanded.length).toBe(2);
  });

  it('keeps co-located public pins selectable at high zoom', () => {
    const clusters = clusterPropertiesByGrid([makeProp('1', 12.97, 77.59, 1), makeProp('2', 12.97, 77.59, 2)], 17);
    expect(clusters.map((cluster) => cluster.properties.length)).toEqual([2]);
  });

  it('keeps bounds within the backend coordinate range', () => {
    expect(mapViewportBounds({ getNorth: () => 95, getSouth: () => -91, getEast: () => 181, getWest: () => 160 }))
      .toEqual({ north: 90, south: -90, east: 180, west: -180 });
  });

  it('builds OpenStreetMap directions URL without paid routing APIs', () => {
    expect(externalDirectionsUrl(12.9784, 77.6408)).toBe(
      'https://www.openstreetmap.org/directions?to=12.9784%2C77.6408'
    );
  });
});
