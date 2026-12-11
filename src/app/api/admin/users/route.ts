import { z } from 'zod';
import { found, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

export const GET = route(async () => success(await rpc('bhoomi_admin_data',{ dataset:'users' },'staff')));
export const PATCH = route(async (request: Request) => {
  const body = await readJson(request,z.object({ userId:id, isSuspended:z.boolean(), suspensionReason:z.string().max(2000).optional() }));
  return success(found(await rpc('bhoomi_suspend',{ target_id:body.userId, suspended:body.isSuspended, reason_text:body.suspensionReason ?? '' },'admin')));
});
