import { z } from 'zod';
import { database, queryResult, readJson, route, success } from '@/lib/api/http';
import { id, searchInput } from '@/lib/api/validation';

export const GET = route(async () => {
  const db = await database('member');
  return success(queryResult(await db.from('saved_searches').select('*').order('created_at',{ascending:false}).limit(100)));
});
export const POST = route(async (request:Request) => {
  const input=await readJson(request,z.object({ name:z.string().trim().min(1).max(100), filters:searchInput }));
  const db = await database('member');
  return success(queryResult(await db.from('saved_searches').insert(input).select('*').single()),201);
});
export const DELETE = route(async (request:Request) => {
  const target=id.parse(new URL(request.url).searchParams.get('id'));
  const db=await database('member');
  queryResult(await db.from('saved_searches').delete().eq('id',target));
  return success(true);
});
