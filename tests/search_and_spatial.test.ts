import { describe, it, expect, beforeAll } from 'vitest';
import { PropertyRepository } from '../src/lib/data/repository';

describe('Search & Spatial Bounding Box Tests', () => {
  const actorId = '00000000-0000-0000-0000-000000000003';

  beforeAll(() => {
    // Seed isolated test properties for testing search & spatial queries
    PropertyRepository.create(
      {
        title: 'Sea-Facing 3 BHK Test Haven',
        price: 87500000,
        status: 'published',
        transaction_type: 'buy',
        location: {
          id: 'test-loc-1',
          property_id: '',
          state: 'Maharashtra',
          city: 'Mumbai',
          locality: 'Bandra West',
          pin_code: '400050',
          address_line: 'Perry Cross Road, Bandra West, Mumbai',
          latitude: 19.0607,
          longitude: 72.8258,
          approx_latitude: 19.0618,
          approx_longitude: 72.8267,
          hide_exact_address: true,
        },
      },
      actorId
    );

    PropertyRepository.create(
      {
        title: 'Spacious 2 BHK Rental Flat',
        price: 42000,
        status: 'published',
        transaction_type: 'rent',
        location: {
          id: 'test-loc-2',
          property_id: '',
          state: 'Telangana',
          city: 'Hyderabad',
          locality: 'Gachibowli',
          pin_code: '500032',
          address_line: 'Financial District, Gachibowli, Hyderabad',
          latitude: 17.4401,
          longitude: 78.3489,
          approx_latitude: 17.4415,
          approx_longitude: 78.3502,
          hide_exact_address: true,
        },
      },
      actorId
    );
  });

  it('filters published properties by city', () => {
    const { properties } = PropertyRepository.search({ city: 'Mumbai' });
    expect(properties.length).toBeGreaterThan(0);
    properties.forEach((p) => {
      expect(p.location?.city.toLowerCase()).toBe('mumbai');
    });
  });

  it('filters by transaction type (Buy / Rent / Lease)', () => {
    const { properties: buyProps } = PropertyRepository.search({ transaction_type: 'buy' });
    expect(buyProps.length).toBeGreaterThan(0);
    buyProps.forEach((p) => expect(p.transaction_type).toBe('buy'));

    const { properties: rentProps } = PropertyRepository.search({ transaction_type: 'rent' });
    expect(rentProps.length).toBeGreaterThan(0);
    rentProps.forEach((p) => expect(p.transaction_type).toBe('rent'));
  });

  it('filters by price limits', () => {
    const min = 40000000;
    const max = 90000000;
    const { properties } = PropertyRepository.search({ min_price: min, max_price: max });
    expect(properties.length).toBeGreaterThan(0);
    properties.forEach((p) => {
      expect(p.price).toBeGreaterThanOrEqual(min);
      expect(p.price).toBeLessThanOrEqual(max);
    });
  });

  it('filters properties within geographic bounding box', () => {
    // Mumbai coordinates bounding box: approx 18.9 to 19.3 North, 72.7 to 73.0 East
    const bounds = {
      north: 19.3,
      south: 18.9,
      east: 73.0,
      west: 72.7,
    };

    const { properties } = PropertyRepository.search({ bounds });
    expect(properties.length).toBeGreaterThan(0);
    properties.forEach((p) => {
      expect(p.location?.latitude).toBeLessThanOrEqual(bounds.north);
      expect(p.location?.latitude).toBeGreaterThanOrEqual(bounds.south);
      expect(p.location?.longitude).toBeLessThanOrEqual(bounds.east);
      expect(p.location?.longitude).toBeGreaterThanOrEqual(bounds.west);
    });
  });

  it('detects potential duplicate properties in nearby coordinates and price band', () => {
    // Target location close to the Bandra listing (19.0607, 72.8258, price ₹8.75 Cr)
    const duplicates = PropertyRepository.findDuplicates(19.061, 72.826, 87500000);
    expect(duplicates.length).toBeGreaterThan(0);
    expect(duplicates[0].title).toContain('Sea-Facing 3 BHK');
  });
});
