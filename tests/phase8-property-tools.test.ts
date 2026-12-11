import { describe, expect, it } from 'vitest';
import { annualizeSchedule, amortizationSchedule, calculateAffordability, calculateEmi, rentalAffordability } from '@/features/calculators/financial';
import { AREA_UNIT_OPTIONS, convertArea, sqFtFactor, unitConventions } from '@/features/calculators/area';
import { comparisonHref, comparisonIds, priceBasis, updateComparison } from '@/lib/compare/selection';
import { parseSearchFilters, serializeSearchFilters } from '@/features/customer/searchFilters';
import { listingInput, searchInput } from '@/lib/api/validation';
import type { Property } from '@/types';

const ids = ['11111111', '22222222', '33333333', '44444444'].map((s) => `${s}-1000-4000-8000-100000000001`);

describe('comparison selection', () => {
  it('deduplicates, validates and caps persisted and shared selections', () => {
    expect(comparisonIds([undefined, 'private-token', ids[0], ids[0], ...ids])).toEqual(ids.slice(0, 3));
    expect(comparisonHref(ids.slice(0, 2))).toBe(`/compare?ids=${ids.slice(0, 2).join(',')}`);
    expect(comparisonIds({ ids })).toEqual([]);
    expect(searchInput.parse({ ids: ids.slice(0, 3).join(',') }).ids).toBe(ids.slice(0, 3).join(','));
    expect(searchInput.safeParse({ ids: ids.join(',') }).success).toBe(false);
  });

  it('holds the current three selections until a replacement is chosen', () => {
    const selected = ids.slice(0, 3);
    expect(updateComparison(selected, ids[3])).toEqual(selected);
    expect(updateComparison(selected, ids[3], ids[1])).toEqual([ids[0], ids[3], ids[2]]);
    expect(updateComparison(selected, ids[0])).toEqual(ids.slice(1, 3));
  });

  it('separates sales, recurring rent, lease and currency', () => {
    const base = { currency: 'INR', rental_frequency: 'month' } as Property;
    const sale = priceBasis({ ...base, transaction_type: 'buy' });
    const rent = priceBasis({ ...base, transaction_type: 'rent' });
    expect(new Set([sale, rent, priceBasis({ ...base, transaction_type: 'lease' }),
      priceBasis({ ...base, transaction_type: 'rent', rental_frequency: 'year' }),
      priceBasis({ ...base, transaction_type: 'rent', currency: 'USD' })]).size).toBe(5);
  });
});

describe('loan schedules and affordability', () => {
  it('repays principal and reconciles monthly and annual amortization totals', () => {
    const input = { principal: 5000000, annualRatePercent: 8.5, tenureYears: 13 / 12 };
    const monthly = amortizationSchedule(input);
    const annual = annualizeSchedule(monthly);
    expect(monthly).toHaveLength(13);
    expect(annual).toHaveLength(2);
    expect(monthly[12].balance).toBe(0);
    expect(annual.reduce((sum, row) => sum + row.principal, 0)).toBeCloseTo(input.principal, 5);
    expect(Math.round(annual.reduce((sum, row) => sum + row.interest, 0))).toBe(calculateEmi(input).totalInterest);
    expect(annual[1].payment).toBe(monthly[12].payment);
  });

  it('handles a zero interest loan and tiny rates without floating-point cancellation', () => {
    const input = { principal: 100000, annualRatePercent: 0, tenureYears: 1 };
    const schedule = amortizationSchedule(input);
    expect(schedule.reduce((sum, row) => sum + row.payment, 0)).toBeCloseTo(100000, 8);
    expect(schedule.every((row) => row.interest === 0)).toBe(true);
    expect(calculateEmi({ ...input, annualRatePercent: 1e-12 }).monthlyEmi).toBe(8333);
    expect(amortizationSchedule({ ...input, tenureYears: 0 })).toEqual([]);
  });

  it('reserves emergency savings and upfront costs and caps the EMI by remaining cash flow', () => {
    expect(calculateAffordability({
      monthlyIncome: 80000, monthlyExpenses: 60000, existingEmis: 10000, monthlyHousingCosts: 2000,
      downPayment: 500000, emergencySavings: 200000, upfrontCosts: 100000, annualRatePercent: 0, tenureYears: 10,
    })).toEqual({ maxMonthlyEmi: 8000, maxLoanAmount: 960000, maxPropertyBudget: 1160000 });
  });

  it('caps rent with both cash flow and the available deposit', () => {
    const input = { monthlyIncome: 60000, monthlyExpenses: 20000, existingEmis: 3000, monthlyHousingCosts: 2000,
      availableSavings: 65000, emergencySavings: 30000, upfrontCosts: 5000, depositMonths: 3 };
    expect(rentalAffordability(input)).toEqual({ maxRent: 10000, maxDeposit: 30000 });
    expect(rentalAffordability({ ...input, depositMonths: 0 }).maxRent).toBe(16000);
    expect(rentalAffordability({ ...input, availableSavings: 0 }).maxRent).toBe(0);
  });

  it('preserves a zero deposit budget and validates monthly rent search', () => {
    const params = serializeSearchFilters(parseSearchFilters(new URLSearchParams('type=rent&maxMonthlyRent=10000&maxDeposit=0')));
    expect(searchInput.parse(Object.fromEntries(params))).toMatchObject({ type: 'rent', maxMonthlyRent: 10000, maxDeposit: 0 });
  });
});

describe('regional area conventions', () => {
  it('provides a known factor for every listed unit', () => {
    expect(AREA_UNIT_OPTIONS).toHaveLength(17);
    for (const unit of AREA_UNIT_OPTIONS) expect(sqFtFactor(unit, unitConventions(unit)[0])).toBeGreaterThan(0);
  });

  it('uses distinct Katha dimensions and converts Bigha and local subunits', () => {
    expect(convertArea(1, 'katha', 'sq_ft', 'assam')).toBe(2880);
    expect(convertArea(1, 'katha', 'sq_ft', 'bengal')).toBe(720);
    expect(convertArea(1, 'katha', 'sq_ft', 'bihar_pucca')).toBe(1361.25);
    expect(convertArea(1, 'bigha', 'lessa', 'assam', 'assam')).toBe(100);
    expect(convertArea(1, 'bigha', 'biswa', 'up_pucca', 'up_pucca')).toBe(20);
    expect(convertArea(1, 'marla', 'sq_ft', 'marla_225')).toBe(225);
    expect(convertArea(1, 'acre', 'sq_m')).toBeCloseTo(4046.8564224, 8);
    expect(convertArea(1, 'katha', 'sq_ft')).toBe(0);
  });

  it('rejects mismatched regional conventions at the listing API boundary', () => {
    const payload = {
      title: 'Example area', description: 'Fixture', transaction_type: 'buy', property_category: 'plot_land',
      seller_type: 'owner', price: 10000, status: 'draft',
      location: { state: 'Assam', city: 'Guwahati', locality: 'Example', pin_code: '781001', latitude: 26.14, longitude: 91.74 },
      attributes: { carpet_area: 1.234567, area_unit: 'katha', regional_convention: 'assam' },
    };
    expect(listingInput.parse(payload).attributes.carpet_area).toBe(1.234567);
    expect(listingInput.safeParse({ ...payload, attributes: { ...payload.attributes, regional_convention: 'up_pucca' } }).success).toBe(false);
  });
});
