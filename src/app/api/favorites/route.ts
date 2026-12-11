import { z } from 'zod';
import { database, found, queryResult, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

export const GET = route(async () => {
  const db = await database('member');
  return success(queryResult(await db.from('favorites').select('property_id').limit(500)));
});
export const PUT = route(async (request: Request) => {
  const body = await readJson(request,z.object({ property_id:id, saved:z.boolean() }));
  return success(found(await rpc('bhoomi_favorite',{ listing_id:body.property_id, saved:body.saved })));
});
