import { z } from 'zod';
import { NextResponse } from 'next/server';
import { database, found, queryResult, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

export const GET = route(async () => {
  const db = await database('member');
  const [activity, unread] = await Promise.all([
    db.from('notifications').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }).limit(100),
    db.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
  ]);
  const data = queryResult(activity);
  queryResult(unread);
  return NextResponse.json({ success: true, data, unreadCount: unread.count ?? 0 }, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
});
export const PATCH = route(async (request: Request) => {
  const input=await readJson(request,z.object({ id }));
  return success(found(await rpc('bhoomi_mark_notification',{notification_id:input.id})));
});
