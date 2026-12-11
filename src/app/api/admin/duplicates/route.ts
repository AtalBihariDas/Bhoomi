import { z } from 'zod';
import { route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

export const GET = route(async (request: Request) => {
  const input = z.object({ lat:z.coerce.number().min(-90).max(90), lng:z.coerce.number().min(-180).max(180), price:z.coerce.number().min(1).max(9999999999), excludeId:id.optional() })
    .parse(Object.fromEntries(new URL(request.url).searchParams));
  return success(await rpc('bhoomi_duplicates',{ latitude:input.lat,longitude:input.lng,asking_price:input.price,exclude_id:input.excludeId ?? null },'staff'));
});
