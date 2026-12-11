import { z } from 'zod';
import { ApiError, database, readJson, route, rpc, success } from '@/lib/api/http';
import { appOrigin } from '@/lib/supabase/config';

type Coordinates = { lat: number; lng: number };
const input = z.object({ query: z.string().trim().min(3).max(160) });
const cache = new Map<string, { data: Coordinates | null; expires: number }>();
const day = 24 * 60 * 60 * 1000;

export const POST = route(async (request: Request) => {
  const { query } = await readJson(request, input);
  await database('member');
  const contact = process.env.NOMINATIM_CONTACT_EMAIL?.trim();
  if (!contact || !z.email().safeParse(contact).success) {
    throw new ApiError(503, 'Address lookup is unavailable. Use the pin or enter coordinates.');
  }
  const key = query.toLowerCase().replace(/\s+/g, ' ');
  const found = cache.get(key);
  if (found && found.expires > Date.now()) return success(found.data);
  if (!(await rpc('bhoomi_reserve_geocode'))) throw new ApiError(429, 'Address lookup is busy. Try again shortly.');

  const endpoint = new URL(process.env.NOMINATIM_SEARCH_URL || 'https://nominatim.openstreetmap.org/search');
  endpoint.search = new URLSearchParams({ format:'jsonv2', limit:'1', countrycodes:'in', q:query }).toString();
  let data: Coordinates | null;
  try {
    const response = await fetch(endpoint, {
      cache:'no-store',
      redirect:'error',
      headers: { Accept:'application/json', 'User-Agent':`Bhoomi/1.0 (+${appOrigin()}; contact: ${contact})` },
      signal:AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error('Upstream error');
    const match = z.array(z.object({ lat:z.coerce.number().min(-90).max(90), lon:z.coerce.number().min(-180).max(180) }))
      .parse(await response.json())[0];
    data = match ? { lat: Number(match.lat.toFixed(6)), lng: Number(match.lon.toFixed(6)) } : null;
  } catch {
    throw new ApiError(503, 'Address lookup is temporarily unavailable. Use the pin or enter coordinates.');
  }

  if (cache.size >= 500) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { data, expires: Date.now() + day });
  return success(data);
});
