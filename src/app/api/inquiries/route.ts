import { z } from 'zod';
import { found, readJson, route, rpc, success } from '@/lib/api/http';
import { id, message, phone } from '@/lib/api/validation';

export const GET = route(async () => success(await rpc('bhoomi_inquiries')));
export const POST = route(async (request: Request) => {
  const body = await readJson(request,z.object({ property_id:id, message, scheduled_date:z.iso.date().optional(), sender_phone:phone.optional() }));
  return success(found(await rpc('bhoomi_inquire', {
    listing_id:body.property_id, body:body.message, visit_date:body.scheduled_date ?? null, share_phone:body.sender_phone ?? null,
  })),201);
});
