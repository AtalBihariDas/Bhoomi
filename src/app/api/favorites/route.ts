import { z } from 'zod';
import { database, found, queryResult, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';
import type { Property } from '@/types';

export const GET = route(async (request: Request) => {
  const db = await database('member');
  const saved = queryResult(await db.from('favorites').select('property_id').limit(500)) ?? [];
  if (new URL(request.url).searchParams.get('include') !== 'properties') return success(saved);

  // The search RPC applies the same public listing projection and expiry rules as Explore.
  const batches: Promise<Property[]>[] = [];
  for (let offset = 0; offset < saved.length; offset += 100) {
    const entries = saved.slice(offset, offset + 100);
    batches.push((async () => {
      const result = queryResult(await db.rpc('bhoomi_search', {
        filters: { ids: entries.map(({ property_id }) => property_id).join(',') },
        page_number: 1, page_size: entries.length,
      }));
      return (result as { data?: Property[] } | null)?.data ?? [];
    })());
  }
  return success((await Promise.all(batches)).flat());
});
export const PUT = route(async (request: Request) => {
  const body = await readJson(request,z.object({ property_id:id, saved:z.boolean() }));
  return success(found(await rpc('bhoomi_favorite',{ listing_id:body.property_id, saved:body.saved })));
});
