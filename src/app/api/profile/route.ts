import { z } from 'zod';
import { readJson, route, rpc, success } from '@/lib/api/http';
import { phone } from '@/lib/api/validation';

export const GET = route(async () => success(await rpc('bhoomi_profile')));
export const PATCH = route(async (request: Request) => {
  const body = await readJson(request,z.object({ name:z.string().trim().min(1).max(120), phone:phone.nullable() }));
  return success(await rpc('bhoomi_contact',{ contact_name:body.name, contact_phone:body.phone }));
});
