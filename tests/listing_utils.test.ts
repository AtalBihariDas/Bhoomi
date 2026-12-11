import { describe, expect, it } from 'vitest';
import {
  calculateMonthlyTotalRent,
  calculatePricePerSqFt,
  computeListingQuality,
  isLandProperty,
  isStudentProperty,
} from '@/features/lister/listingUtils';

describe('Listing submission utilities', () => {
  it('detects context-sensitive land and student property types', () => {
    expect(isLandProperty('plot_land')).toBe(true);
    expect(isLandProperty('commercial_land')).toBe(true);
    expect(isLandProperty('apartment')).toBe(false);

    expect(isStudentProperty('pg', 'pg')).toBe(true);
    expect(isStudentProperty('rent', 'hostel')).toBe(true);
    expect(isStudentProperty('buy', 'apartment')).toBe(false);
  });

  it('calculates total monthly rent and price per sq.ft accurately', () => {
    expect(
      calculateMonthlyTotalRent({ rent: 22000, maintenance: 2500, electricity: 1500, otherCharges: 500 })
    ).toBe(26500);
    expect(calculatePricePerSqFt({ price: 9000000, area: 100, unit: 'sq_yard' })).toBe(10000);
    expect(calculatePricePerSqFt({ price: 0, area: 1000, unit: 'sq_ft' })).toBe(0);
  });

  it('computes listing completeness percentage and helpful hints', () => {
    const partial = computeListingQuality({
      title: 'Short',
      description: 'Too short',
      price: 0,
      area: 0,
      state: 'Karnataka',
      city: 'Bengaluru',
      locality: 'Indiranagar',
      pinCode: '560038',
      photoCount: 0,
      hasContactOrLocation: true,
    });
    expect(partial.percentage).toBe(25);
    expect(partial.missing).toContain('Title');
    expect(partial.missing).toContain('Photos');

    const full = computeListingQuality({
      title: 'Spacious 2BHK in Indiranagar',
      description: 'Bright east-facing 2BHK flat close to metro and parks.',
      price: 8500000,
      area: 1150,
      state: 'Karnataka',
      city: 'Bengaluru',
      locality: 'Indiranagar',
      pinCode: '560038',
      photoCount: 2,
      hasContactOrLocation: true,
    });
    expect(full.percentage).toBe(100);
    expect(full.missing).toEqual([]);
  });
});
