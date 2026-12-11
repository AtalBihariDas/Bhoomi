// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Indian Real Estate Currency, Area & Phone Formatters
// ==============================================================================

import type { AreaUnit, Property } from '@/types';
import { AREA_UNITS } from '@/features/calculators/area';

/**
 * Formats a monetary number into Indian Rupee representation (Crores / Lakhs / Thousands)
 * Examples:
 * 12500000 -> "₹1.25 Cr"
 * 4500000  -> "₹45 L"
 * 35000    -> "₹35,000 / mo" (if perMonth is true)
 */
export function formatIndianPrice(amount: number, options?: { perMonth?: boolean; compact?: boolean }): string {
  if (isNaN(amount) || amount === 0) return '₹0';

  const isRent = options?.perMonth ?? false;
  const suffix = isRent ? '/mo' : '';

  if (amount >= 10000000) {
    // 1 Crore = 10,000,000
    const inCr = amount / 10000000;
    const formatted = inCr % 1 === 0 ? inCr.toString() : inCr.toFixed(2).replace(/\.?0+$/, '');
    return `₹${formatted} Cr${suffix ? ' ' + suffix : ''}`;
  }

  if (amount >= 100000) {
    // 1 Lakh = 100,000
    const inLakh = amount / 100000;
    const formatted = inLakh % 1 === 0 ? inLakh.toString() : inLakh.toFixed(2).replace(/\.?0+$/, '');
    return `₹${formatted} L${suffix ? ' ' + suffix : ''}`;
  }

  // Format with Indian commas for smaller numbers
  const indianFormatted = formatIndianNumber(amount);
  return `₹${indianFormatted}${suffix ? ' ' + suffix : ''}`;
}

export function listingRateSuffix(property: Pick<Property, 'transaction_type' | 'rental_frequency'>): string {
  if (property.transaction_type === 'buy') return '';
  return property.rental_frequency ? ` / ${property.rental_frequency}` : ' (period unspecified)';
}

export function formatListingPrice(property: Pick<Property, 'price' | 'currency' | 'transaction_type' | 'rental_frequency'>): string {
  const amount = property.currency && property.currency !== 'INR'
    ? `${property.currency} ${formatIndianNumber(property.price)}`
    : formatIndianPrice(property.price);
  return amount + listingRateSuffix(property);
}

/**
 * Formats a number with Indian comma separators (e.g., 1,00,000 instead of 100,000)
 */
export function formatIndianNumber(num: number): string {
  const parts = num.toString().split('.');
  let lastThree = parts[0].substring(parts[0].length - 3);
  const otherNumbers = parts[0].substring(0, parts[0].length - 3);
  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }
  const res = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;
  return parts.length > 1 ? res + '.' + parts[1] : res;
}

/**
 * Calculates and formats price per square foot
 */
export function formatPricePerSqFt(price: number, carpetArea: number): string {
  if (!price || !carpetArea || carpetArea <= 0) return '';
  const rate = Math.round(price / carpetArea);
  return `₹${formatIndianNumber(rate)} / sq.ft`;
}

/**
 * Normalizes an Indian phone number to E.164 format (+91XXXXXXXXXX)
 * Accepts:
 * "9876543210" -> "+919876543210"
 * "09876543210" -> "+919876543210"
 * "+919876543210" -> "+919876543210"
 * "+91 98765 43210" -> "+919876543210"
 */
export function normalizeIndianPhone(input: string): string {
  if (!input) return '';
  // Remove all spaces, dashes, parentheses
  let cleaned = input.replace(/[\s\-\(\)]/g, '');

  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.substring(3);
  } else if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.substring(2);
  }

  return `+91${cleaned}`;
}

/**
 * Validates whether an Indian mobile number is valid (10 digits starting with 6, 7, 8, or 9)
 */
export function isValidIndianMobile(input: string): boolean {
  if (!input) return false;
  const normalized = normalizeIndianPhone(input);
  // Must be +91 followed by 10 digits starting with 6-9
  return /^\+91[6-9]\d{9}$/.test(normalized);
}

export { convertArea } from '@/features/calculators/area';

export function formatArea(amount: number, unit: AreaUnit = 'sq_ft'): string {
  const shorthand: Partial<Record<AreaUnit, string>> = { sq_ft: 'sq.ft', sq_m: 'm²', sq_yard: 'sq.yd (Gaj)' };
  return `${new Intl.NumberFormat('en-IN', { maximumSignificantDigits: 12 }).format(amount)} ${shorthand[unit] || AREA_UNITS[unit] || 'sq.ft'}`;
}

/**
 * Formats standard Indian dates (e.g., 27 Oct 2026)
 */
export function formatIndianDate(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
