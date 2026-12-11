import type { Property } from '@/types';

export interface MapCluster {
  id: string;
  latitude: number;
  longitude: number;
  properties: Property[];
}

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatMarkerPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '₹—';
  if (price >= 10000000) return `₹${(price / 10000000).toFixed(price % 10000000 === 0 ? 0 : 2)} Cr`;
  if (price >= 100000) return `₹${(price / 100000).toFixed(price % 100000 === 0 ? 0 : 1)} L`;
  if (price >= 1000) return `₹${Math.round(price / 1000)}K`;
  return `₹${Math.round(price)}`;
}

export function clusterPropertiesByGrid(properties: Property[], zoom: number): MapCluster[] {
  const valid = properties.filter(
    (p) =>
      typeof p.location?.latitude === 'number' &&
      typeof p.location?.longitude === 'number' &&
      Number.isFinite(p.location.latitude) &&
      Number.isFinite(p.location.longitude)
  );

  // At high zoom (>= 14), show individual property markers without clustering.
  if (zoom >= 14) {
    return valid.map((p) => ({
      id: p.id,
      latitude: p.location!.latitude,
      longitude: p.location!.longitude,
      properties: [p],
    }));
  }

  const cellSizeDeg = zoom <= 6 ? 2.0 : zoom <= 9 ? 0.5 : zoom <= 11 ? 0.15 : 0.04;
  const buckets = new Map<string, Property[]>();

  for (const prop of valid) {
    const latKey = Math.floor(prop.location!.latitude / cellSizeDeg);
    const lngKey = Math.floor(prop.location!.longitude / cellSizeDeg);
    const key = `${latKey}:${lngKey}`;
    const list = buckets.get(key) ?? [];
    list.push(prop);
    buckets.set(key, list);
  }

  const clusters: MapCluster[] = [];
  for (const [key, list] of buckets.entries()) {
    const avgLat = list.reduce((sum, p) => sum + p.location!.latitude, 0) / list.length;
    const avgLng = list.reduce((sum, p) => sum + p.location!.longitude, 0) / list.length;
    clusters.push({
      id: list.length === 1 ? list[0].id : `cluster-${key}`,
      latitude: avgLat,
      longitude: avgLng,
      properties: list,
    });
  }

  return clusters;
}

export function externalDirectionsUrl(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/directions?to=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

const geocodeCache = new Map<string, { lat: number; lng: number } | null>();
let lastGeocodeAt = 0;

/**
 * Policy-compliant optional Nominatim geocoder:
 * - Explicit submit only (never autocomplete)
 * - In-memory cache + >= 1.1s request spacing
 * - Graceful null fallback if unavailable
 */
export async function geocodeLocationOnce(query: string): Promise<{ lat: number; lng: number } | null> {
  const normalized = query.trim().toLowerCase();
  if (normalized.length < 3) return null;
  if (geocodeCache.has(normalized)) {
    return geocodeCache.get(normalized) ?? null;
  }

  const now = Date.now();
  const waitMs = Math.max(0, 1100 - (now - lastGeocodeAt));
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  lastGeocodeAt = Date.now();

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(query.trim())}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      geocodeCache.set(normalized, null);
      return null;
    }
    const rows = (await res.json()) as { lat?: string; lon?: string }[];
    const first = rows?.[0];
    if (!first?.lat || !first?.lon) {
      geocodeCache.set(normalized, null);
      return null;
    }
    const result = {
      lat: Number(Number(first.lat).toFixed(6)),
      lng: Number(Number(first.lon).toFixed(6)),
    };
    if (!Number.isFinite(result.lat) || !Number.isFinite(result.lng)) {
      geocodeCache.set(normalized, null);
      return null;
    }
    geocodeCache.set(normalized, result);
    return result;
  } catch {
    return null;
  }
}
