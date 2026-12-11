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

  // Keep identical public coordinates grouped at high zoom so no marker is hidden.
  const cellSizeDeg = zoom >= 14 ? null : zoom <= 6 ? 2 : zoom <= 9 ? 0.5 : zoom <= 11 ? 0.15 : 0.04;
  const buckets = new Map<string, Property[]>();

  for (const prop of valid) {
    const latKey = cellSizeDeg ? Math.floor(prop.location!.latitude / cellSizeDeg) : prop.location!.latitude;
    const lngKey = cellSizeDeg ? Math.floor(prop.location!.longitude / cellSizeDeg) : prop.location!.longitude;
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

export function mapViewportBounds(bounds: {
  getNorth(): number; getSouth(): number; getEast(): number; getWest(): number;
}) {
  const clamp = (value: number, limit: number) => Number(Math.max(-limit, Math.min(limit, value)).toFixed(4));
  const west = bounds.getWest();
  const east = bounds.getEast();
  // A viewport crossing the date line cannot fit a single backend east/west interval.
  const wraps = west < -180 || east > 180;
  return { north: clamp(bounds.getNorth(), 90), south: clamp(bounds.getSouth(), 90),
    west: wraps ? -180 : clamp(west, 180), east: wraps ? 180 : clamp(east, 180) };
}
