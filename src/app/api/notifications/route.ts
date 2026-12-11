import { z } from 'zod';
import { database, found, queryResult, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

export const GET = route(async () => {
  const db = await database('member');
  return success(queryResult(await db.from('notifications').select('*').order('created_at',{ascending:false}).limit(100)));
});
export const PATCH = route(async (request: Request) => {
  const input=await readJson(request,z.object({ id }));
  return success(found(await rpc('bhoomi_mark_notification',{notification_id:input.id})));
});
