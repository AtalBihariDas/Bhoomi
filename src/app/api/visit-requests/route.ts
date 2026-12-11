import { z } from 'zod';
import { database, found, queryResult, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';
export const GET = route(async (request:Request) => {
  const thread = id.parse(new URL(request.url).searchParams.get('conversationId'));
  const db = await database('member');
  found(queryResult(await db.from('conversations').select('id').eq('id',thread).maybeSingle()));
  return success(queryResult(await db.from('visit_requests').select('*').eq('conversation_id',thread).order('proposed_date').limit(50)));
});
export const PATCH = route(async (request:Request) => {
  const data = await readJson(request,z.object({ id,status:z.enum(['accepted','declined','cancelled']) }));
  return success(found(await rpc('bhoomi_visit_status',{request_id:data.id,next_status:data.status})));
});
