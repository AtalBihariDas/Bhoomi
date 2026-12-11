import { z } from 'zod';
import { NextResponse } from 'next/server';
import { found, readJson, route, rpc, success } from '@/lib/api/http';
import { id } from '@/lib/api/validation';

type Context = { params: Promise<{ id: string }> };
export const GET = route(async (request: Request, context: Context) => {
  const listing_key = z.string().min(1).max(160).parse((await context.params).id);
  const include_history = new URL(request.url).searchParams.get('includeVersions') === 'true';
  const result = found(await rpc('bhoomi_listing_detail', { listing_key, include_history }, 'public'));
  return NextResponse.json({ success: true, ...result }, { headers: { 'Cache-Control': 'private, no-store' } });
});

export const PATCH = route(async (request: Request, context: Context) => {
  const listing_id = id.parse((await context.params).id);
  const body = await readJson(request, z.union([
    z.object({
      status: z.enum(['pending_review','published','paused','sold','rented','archived']),
      change_reason: z.string().trim().max(500).optional(),
    }).strict(),
    z.object({ title:z.string().trim().min(1).max(160), description:z.string().trim().min(1).max(6000),price:z.number().min(0).max(9999999999) }),
  ]));
  return success(found('status' in body
    ? await rpc('bhoomi_change_status', { listing_id, next_status: body.status })
    : await rpc('bhoomi_edit_listing', { listing_id, new_title:body.title,new_description:body.description,new_price:body.price })));
});
