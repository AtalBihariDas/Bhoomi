import { convertArea } from '@/features/calculators/area';
import type { AreaConvention, AreaUnit, PropertyCategory, TransactionType } from '@/types';

export interface PropertyOption {
  id: string;
  label: string;
  category: PropertyCategory;
  subtype?: string;
  group: 'residential' | 'land' | 'commercial' | 'student';
}

export const PROPERTY_OPTIONS: PropertyOption[] = [
  { id: 'apartment', label: 'Apartment', category: 'apartment', group: 'residential' },
  { id: 'independent_house', label: 'Independent House', category: 'builder_floor', subtype: 'Independent House', group: 'residential' },
  { id: 'villa', label: 'Villa', category: 'villa', group: 'residential' },
  { id: 'residential_plot', label: 'Residential Plot', category: 'plot_land', subtype: 'Residential Plot', group: 'land' },
  { id: 'agricultural_land', label: 'Agricultural Land', category: 'plot_land', subtype: 'Agricultural Land', group: 'land' },
  { id: 'commercial_property', label: 'Commercial Property', category: 'commercial_showroom', subtype: 'Commercial Property', group: 'commercial' },
  { id: 'office', label: 'Office', category: 'commercial_office', group: 'commercial' },
  { id: 'shop', label: 'Shop', category: 'commercial_shop', group: 'commercial' },
  { id: 'pg', label: 'PG Accommodation', category: 'studio', subtype: 'PG Accommodation', group: 'student' },
  { id: 'hostel', label: 'Hostel', category: 'studio', subtype: 'Hostel', group: 'student' },
  { id: 'single_room', label: 'Single Room', category: 'studio', subtype: 'Single Room', group: 'student' },
  { id: 'shared_flat', label: 'Shared Flat', category: 'apartment', subtype: 'Shared Flat', group: 'student' },
];

export function isLandProperty(category: PropertyCategory): boolean {
  return category === 'plot_land' || category === 'commercial_land';
}

export function isCommercialProperty(category: PropertyCategory): boolean {
  return category.startsWith('commercial_') || category === 'industrial_shed';
}

export function isStudentProperty(transactionType: TransactionType, optionId: string): boolean {
  return transactionType === 'pg' || ['pg', 'hostel', 'single_room', 'shared_flat'].includes(optionId);
}

export function calculateMonthlyTotalRent({
  rent,
  maintenance,
  electricity,
  otherCharges,
}: {
  rent: number;
  maintenance: number;
  electricity: number;
  otherCharges: number;
}): number {
  const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
  return Math.round(safe(rent) + safe(maintenance) + safe(electricity) + safe(otherCharges));
}

export function calculatePricePerSqFt({
  price,
  area,
  unit,
  convention,
}: {
  price: number;
  area: number;
  unit: AreaUnit;
  convention?: AreaConvention;
}): number {
  if (!Number.isFinite(price) || !Number.isFinite(area) || price <= 0 || area <= 0) return 0;
  const sqFt = convertArea(area, unit, 'sq_ft', convention);
  if (sqFt <= 0) return 0;
  return Math.round(price / sqFt);
}

export interface QualityCheckInput {
  title: string;
  description: string;
  price: number;
  area: number;
  state: string;
  city: string;
  locality: string;
  pinCode: string;
  photoCount: number;
  hasContactOrLocation: boolean;
}

export interface QualityCheckResult {
  percentage: number;
  missing: string[];
  hints: string[];
}

export function computeListingQuality(input: QualityCheckInput): QualityCheckResult {
  const checks: { label: string; ok: boolean; weight: number; hint: string }[] = [
    {
      label: 'Title',
      ok: input.title.trim().length >= 8,
      weight: 15,
      hint: 'Add a clear, descriptive title (at least 8 characters).',
    },
    {
      label: 'Description',
      ok: input.description.trim().length >= 25,
      weight: 15,
      hint: 'Describe key highlights and surroundings (at least 25 characters).',
    },
    {
      label: 'Area',
      ok: Number.isFinite(input.area) && input.area > 0,
      weight: 15,
      hint: 'Enter a valid property or plot area.',
    },
    {
      label: 'Price',
      ok: Number.isFinite(input.price) && input.price > 0,
      weight: 15,
      hint: 'Enter the asking price or monthly rent.',
    },
    {
      label: 'Location',
      ok:
        input.state.trim().length > 0 &&
        input.city.trim().length > 0 &&
        input.locality.trim().length > 0 &&
        /^[1-9]\d{5}$/.test(input.pinCode.trim()),
      weight: 20,
      hint: 'Provide state, city, locality, and a valid 6-digit Indian PIN code.',
    },
    {
      label: 'Photos',
      ok: input.photoCount >= 1,
      weight: 15,
      hint: 'Upload at least 1 property photo (up to 6 recommended).',
    },
    {
      label: 'Coordinates / Address',
      ok: input.hasContactOrLocation,
      weight: 5,
      hint: 'Confirm property coordinates or street address.',
    },
  ];

  let score = 0;
  const missing: string[] = [];
  const hints: string[] = [];

  for (const check of checks) {
    if (check.ok) {
      score += check.weight;
    } else {
      missing.push(check.label);
      hints.push(check.hint);
    }
  }

  return { percentage: score, missing, hints };
}

export async function compressImageForUpload(file: File): Promise<File> {
  const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowed.has(file.type)) {
    throw new Error('Select a JPEG, PNG, or WebP image.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Source image must be under 15 MB.');
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    // Target ~200-300 KB WebP where practical.
    let blob: Blob | null = null;
    for (const quality of [0.8, 0.68, 0.55]) {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
      if (blob && blob.size <= 300 * 1024) break;
    }

    if (!blob || blob.size === 0) return file;
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'property';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
  } catch {
    return file;
  }
}
