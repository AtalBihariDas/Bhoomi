import { z } from 'zod';
import { found, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

export const GET = route(async () => success(await rpc('bhoomi_admin_data',{ dataset:'reports' },'staff')));
export const POST = route(async (request: Request) => {
  const body = await readJson(request, z.object({ property_id:id, reason:z.string().trim().min(1).max(160), details:z.string().max(2000).optional() }));
  return success(found(await rpc('bhoomi_report',{ listing_id:body.property_id, reason_text:body.reason, detail_text:body.details ?? '' })),201);
});
