import { z } from 'zod';
import { database, found, queryResult, readJson, route, rpc, success } from '@/lib/api/http';
import { id, message } from '@/lib/api/validation';

type Context = { params: Promise<{id:string}> };
export const GET = route(async (_request:Request, context:Context) => {
  const thread = id.parse((await context.params).id);
  const db = await database('member');
  found(queryResult(await db.from('conversations').select('id').eq('id',thread).maybeSingle()));
  const messages = queryResult(await db.from('messages').select('*').eq('conversation_id',thread).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(100));
  return success(messages?.reverse());
});
export const POST = route(async (request:Request, context:Context) => {
  const thread_id = id.parse((await context.params).id);
  const input = await readJson(request,z.object({ body:message }));
  return success(found(await rpc('bhoomi_send_message',{ thread_id, body:input.body })),201);
});
