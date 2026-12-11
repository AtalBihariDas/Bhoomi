import { describe, it, expect } from 'vitest';
import {
  formatIndianPrice,
  formatIndianNumber,
  formatPricePerSqFt,
  normalizeIndianPhone,
  isValidIndianMobile,
  convertArea,
  formatArea,
} from '../src/lib/formatters';

describe('Indian Currency & Number Formatters', () => {
  it('formats Crores correctly', () => {
    expect(formatIndianPrice(10000000)).toBe('₹1 Cr');
    expect(formatIndianPrice(12500000)).toBe('₹1.25 Cr');
    expect(formatIndianPrice(87500000)).toBe('₹8.75 Cr');
  });

  it('formats Lakhs correctly', () => {
    expect(formatIndianPrice(100000)).toBe('₹1 L');
    expect(formatIndianPrice(4500000)).toBe('₹45 L');
    expect(formatIndianPrice(650000, { perMonth: true })).toBe('₹6.5 L /mo');
  });

  it('formats Thousands with Indian comma separators', () => {
    expect(formatIndianPrice(42000, { perMonth: true })).toBe('₹42,000 /mo');
    expect(formatIndianNumber(125000)).toBe('1,25,000');
    expect(formatIndianNumber(10000000)).toBe('1,00,00,000');
  });

  it('formats price per square foot', () => {
    expect(formatPricePerSqFt(87500000, 1850)).toBe('₹47,297 / sq.ft');
    expect(formatPricePerSqFt(0, 1000)).toBe('');
  });
});

describe('Indian Mobile Phone Normalization & Validation', () => {
  it('normalizes 10-digit Indian numbers into E.164 (+91)', () => {
    expect(normalizeIndianPhone('9876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('+919876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('+91 98765 43210')).toBe('+919876543210');
  });

  it('validates mobile numbers starting with 6, 7, 8, or 9', () => {
    expect(isValidIndianMobile('9876543210')).toBe(true);
    expect(isValidIndianMobile('8765432109')).toBe(true);
    expect(isValidIndianMobile('7654321098')).toBe(true);
    expect(isValidIndianMobile('6543210987')).toBe(true);

    // Invalid numbers: starts with 1, 2, 3, 4, 5 or wrong length
    expect(isValidIndianMobile('1234567890')).toBe(false);
    expect(isValidIndianMobile('98765')).toBe(false);
    expect(isValidIndianMobile('')).toBe(false);
  });
});

describe('Area Conversions (Sq.Ft, Gaj/Sq.Yards, Guntha, Acres)', () => {
  it('converts sq.ft to other Indian land units correctly', () => {
    expect(convertArea(900, 'sq_ft', 'sq_yard')).toBe(100); // 1 sq yard = 9 sq ft
    expect(convertArea(1, 'guntha', 'sq_ft')).toBe(1089);
    expect(convertArea(1, 'acre', 'sq_ft')).toBe(43560);
  });

  it('formats area strings correctly', () => {
    expect(formatArea(1850, 'sq_ft')).toBe('1,850 sq.ft');
    expect(formatArea(200, 'sq_yard')).toBe('200 sq.yd (Gaj)');
  });
});
