import { z } from 'zod';
import { found, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

export const GET = route(async () => success(await rpc('bhoomi_managed_listings',{ queue:true },'staff')));
export const POST = route(async (request: Request) => {
  const body = await readJson(request,z.object({ propertyId:id, decision:z.enum(['published','rejected','changes_requested']), notes:z.string().max(2000).optional() }));
  return success(found(await rpc('bhoomi_change_status',{ listing_id:body.propertyId,next_status:body.decision,notes:body.notes ?? '',moderation:true },'staff')));
});
