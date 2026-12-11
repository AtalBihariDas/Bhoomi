import type { PropertyAttributes } from '@/types';

export const SQUARE_METRES_PER_SQUARE_FOOT = 0.09290304;

export const AREA_UNITS = {
  sq_ft: 'Square feet',
  sq_m: 'Square metres',
  sq_yard: 'Square yards',
  acre: 'Acres',
  hectare: 'Hectares',
  decimal: 'Decimal',
  cent: 'Cent',
  bigha: 'Bigha',
  katha: 'Katha',
  lessa: 'Lessa',
  chhatak: 'Chhatak',
  dhur: 'Dhur',
  kanal: 'Kanal',
  marla: 'Marla',
  biswa: 'Biswa',
  guntha: 'Guntha',
  ground: 'Ground',
} as const;

export type AreaUnit = keyof typeof AREA_UNITS;
export const AREA_UNIT_OPTIONS = Object.keys(AREA_UNITS) as [AreaUnit, ...AreaUnit[]];

type Factors = Partial<Record<AreaUnit, number>>;

export const AREA_CONVENTIONS = {
  standard: { label: 'Standard units', factors: {} },
  assam: { label: 'Assam revenue convention', factors: { bigha: 14400, katha: 2880, lessa: 144 } },
  bengal: { label: 'West Bengal (Kolkata convention)', factors: { bigha: 14400, katha: 720, chhatak: 45 } },
  bihar_pucca: { label: 'Bihar (Patna convention)', factors: { bigha: 27225, katha: 1361.25, dhur: 68.0625 } },
  up_pucca: { label: 'Eastern Uttar Pradesh (20 biswa per bigha)', factors: { bigha: 27225, biswa: 1361.25 } },
  marla_272_25: { label: 'Punjab revenue convention (272.25 sq ft marla)', factors: { marla: 272.25, kanal: 5445 } },
  marla_225: { label: '225 sq ft marla (legacy deed convention)', factors: { marla: 225 } },
  guntha_1089: { label: 'Maharashtra / Karnataka (40 guntha per acre)', factors: { guntha: 1089 } },
  tamil_ground: { label: 'Tamil Nadu (Chennai ground)', factors: { ground: 2400 } },
} satisfies Record<string, { label: string; factors: Factors }>;

export type AreaConvention = keyof typeof AREA_CONVENTIONS;
export const AREA_CONVENTION_OPTIONS = Object.keys(AREA_CONVENTIONS) as [AreaConvention, ...AreaConvention[]];

const STANDARD_FACTORS: Factors = {
  sq_ft: 1, sq_m: 1 / SQUARE_METRES_PER_SQUARE_FOOT, sq_yard: 9, acre: 43560,
  hectare: 10000 / SQUARE_METRES_PER_SQUARE_FOOT, decimal: 435.6, cent: 435.6,
};

export function unitConventions(unit: AreaUnit): AreaConvention[] {
  if (STANDARD_FACTORS[unit]) return ['standard'];
  return AREA_CONVENTION_OPTIONS.filter((code) => (AREA_CONVENTIONS[code].factors as Factors)[unit] !== undefined);
}

export function sqFtFactor(unit: AreaUnit, convention: AreaConvention = 'standard'): number | undefined {
  if (STANDARD_FACTORS[unit]) return STANDARD_FACTORS[unit];
  // Legacy records used Standard for guntha and occasionally for marla.
  if (convention === 'standard' && unit === 'guntha') return 1089;
  if (convention === 'standard' && unit === 'marla') return 272.25;
  return (AREA_CONVENTIONS[convention]?.factors as Factors | undefined)?.[unit];
}

export function convertArea(
  amount: number,
  fromUnit: AreaUnit,
  toUnit: AreaUnit,
  fromConvention: AreaConvention = 'standard',
  toConvention: AreaConvention = 'standard',
): number {
  const from = sqFtFactor(fromUnit, fromConvention);
  const to = sqFtFactor(toUnit, toConvention);
  return Number.isFinite(amount) && amount >= 0 && from && to ? amount * (from / to) : 0;
}

export function propertyAreaSqFt(area?: PropertyAttributes): number | null {
  if (!area) return null;
  if (Number.isFinite(area.normalized_area_sqm) && area.normalized_area_sqm! > 0) {
    return area.normalized_area_sqm! / SQUARE_METRES_PER_SQUARE_FOOT;
  }
  return convertArea(area.carpet_area, area.area_unit, 'sq_ft', area.regional_convention) || null;
}

export function areaToolsHref(amount: number, unit: AreaUnit, convention: AreaConvention = 'standard') {
  return `/tools?${new URLSearchParams({ tool: 'area', area: String(amount), unit, convention })}`;
}
