import type { AreaUnit } from '@/types';

const AREA_CONVERSIONS_TO_SQFT: Record<AreaUnit, number> = {
  sq_ft: 1,
  sq_yard: 9, // 1 Sq. Yard (Gaj) = 9 Sq. Ft
  guntha: 1089, // 1 Guntha = 1,089 Sq. Ft (Western India / Maharashtra / Karnataka)
  acre: 43560, // 1 Acre = 43,560 Sq. Ft
  marla: 272.25, // 1 Marla = 272.25 Sq. Ft (Northern India / Punjab / Haryana)
};

export function convertArea(amount: number, fromUnit: AreaUnit, toUnit: AreaUnit): number {
  if (fromUnit === toUnit) return amount;
  const inSqFt = amount * AREA_CONVERSIONS_TO_SQFT[fromUnit];
  return inSqFt / AREA_CONVERSIONS_TO_SQFT[toUnit];
}
