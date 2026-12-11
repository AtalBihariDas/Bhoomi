import { z } from 'zod';
import { MAX_COMPARE } from '@/lib/compare/selection';
import { AREA_CONVENTIONS, AREA_CONVENTION_OPTIONS, AREA_UNIT_OPTIONS, sqFtFactor } from '@/features/calculators/area';

export const id = z.uuid();
export const message = z.string().trim().min(1).max(4000);
export const phone = z.string().regex(/^\+[1-9]\d{7,14}$/);
const transaction = z.enum(['buy','rent','lease','pg']);
const category = z.enum(['apartment','villa','builder_floor','penthouse','studio','plot_land','commercial_office','commercial_shop','commercial_showroom','commercial_warehouse','commercial_land','industrial_shed','project']);
const seller = z.enum(['owner','agent','builder']);
const furnishing = z.enum(['unfurnished','semi_furnished','fully_furnished']);
const amount = z.number().min(0).max(9999999999);
const text = (size: number) => z.string().trim().max(size);
const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const count = z.number().int().min(0).max(250);
const imageUrl = z.url().max(1000).refine((value) => {
  const url = new URL(value);
  return /^https:\/\/(images|plus)\.unsplash\.com\//.test(value) &&
    url.protocol === 'https:' && ['images.unsplash.com','plus.unsplash.com'].includes(url.hostname) &&
    !url.username && !url.password && !url.port;
});

export const listingInput = z.object({
  title: text(160).min(1), description: text(6000).min(1),
  transaction_type: transaction, property_category: category, subtype: text(100).optional(), seller_type: seller,
  price: amount, maintenance_charge: z.number().min(0).max(99999999).optional(), security_deposit: amount.optional(),
  is_negotiable: z.boolean().optional(), status: z.enum(['draft','pending_review']),
  rental_frequency: z.enum(['day','week','month','year']).optional(),
  expires_at: z.iso.datetime({ offset: true }).refine((value) => Date.parse(value) > Date.now()).optional(),
  location: z.object({
    state: text(100).min(1), city: text(100).min(1), locality: text(160).min(1),
    sub_locality: text(120).optional(), project_society_name: text(160).optional(),
    pin_code: z.string().regex(/^[1-9]\d{5}$/), landmark: text(160).optional(), address_line: text(300).optional(),
    hide_exact_address: z.boolean().optional(),
    latitude, longitude,
  }),
  attributes: z.object({
    bedrooms: count.optional(), bathrooms: count.optional(), balconies: count.optional(),
    carpet_area: z.number().positive().max(99999999), super_built_up_area: z.number().min(0).max(99999999).optional(),
    area_unit: z.enum(AREA_UNIT_OPTIONS), furnishing_status: furnishing.optional(),
    floor_number: z.number().int().min(-10).max(250).optional(), total_floors: count.optional(),
    facing: text(20).optional(), age_of_property: text(50).optional(), rera_id: text(80).optional(),
    amenities: z.array(text(80)).max(40).optional(),
    utilities: z.array(text(80)).max(40).optional(),
    measurement_type: z.enum(['carpet','built_up','super_built_up','land']).optional(),
    regional_convention: z.enum(AREA_CONVENTION_OPTIONS).optional(),
  }).refine(({ area_unit, regional_convention = 'standard' }) => Boolean(sqFtFactor(area_unit, regional_convention))
    && (regional_convention === 'standard' || area_unit in AREA_CONVENTIONS[regional_convention].factors),
    { path: ['regional_convention'], message: 'Choose a convention for the selected area unit.' }),
  media: z.array(z.union([
    z.object({ storage_path: z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp)$/), caption: text(160).optional() }),
    z.object({ url: imageUrl, caption: text(160).optional() }),
  ])).max(10).optional(),
});

const csv = <T>(element: z.ZodType<T, string>) => z.string().max(180)
  .transform((value) => value.split(',')).pipe(z.array(element).min(1).max(12))
  .transform((values) => values.join(','));

export const searchInput = z.object({
  query: text(160).optional(), city: text(100).optional(), state: text(100).optional(), locality: text(160).optional(),
  type: transaction.optional(), category: category.optional(),
  ids: csv(id).refine((value) => value.split(',').length <= MAX_COMPARE).optional(),
  minPrice: z.coerce.number().min(0).max(9999999999).optional(), maxPrice: z.coerce.number().min(0).max(9999999999).optional(),
  minArea: z.coerce.number().min(0).max(99999999).optional(), maxArea: z.coerce.number().min(0).max(99999999).optional(),
  maxMonthlyRent: z.coerce.number().min(0).max(9999999999).optional(),
  maxDeposit: z.coerce.number().min(0).max(9999999999).optional(),
  bedrooms: csv(z.coerce.number<string>().int().min(1).max(250)).optional(),
  bathrooms: csv(z.coerce.number<string>().int().min(1).max(250)).optional(),
  furnishing: csv(furnishing).optional(), sellerType: csv(seller).optional(),
  amenities: csv(text(60).min(1)).optional(),
  verified: z.enum(['true','false']).optional(),
  negotiable: z.enum(['true','false']).optional(),
  student: z.enum(['true','false']).optional(),
  collegeLat: z.coerce.number().pipe(latitude).optional(),
  collegeLng: z.coerce.number().pipe(longitude).optional(),
  maxDistanceKm: z.coerce.number().min(0.5).max(100).optional(),
  nearLat: z.coerce.number().pipe(latitude).optional(),
  nearLng: z.coerce.number().pipe(longitude).optional(),
  nearRadiusKm: z.coerce.number().int().min(1).max(25).optional(),
  sort: z.enum(['newest','price_asc','price_desc','area_desc','relevance']).optional(),
  north: z.coerce.number().pipe(latitude).optional(), south: z.coerce.number().pipe(latitude).optional(),
  east: z.coerce.number().pipe(longitude).optional(), west: z.coerce.number().pipe(longitude).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1), limit: z.coerce.number().int().min(1).max(100).default(12),
}).refine((value) => value.minPrice === undefined || value.maxPrice === undefined || value.minPrice <= value.maxPrice)
  .refine((value) => value.minArea === undefined || value.maxArea === undefined || value.minArea <= value.maxArea)
  .refine(({ nearLat, nearLng, nearRadiusKm }) => [nearLat, nearLng, nearRadiusKm].every((value) => value === undefined)
    || [nearLat, nearLng, nearRadiusKm].every((value) => value !== undefined))
  .refine(({ north,south,east,west }) => [north,south,east,west].every((v) => v === undefined) ||
    (north !== undefined && south !== undefined && east !== undefined && west !== undefined && north >= south && east >= west));
