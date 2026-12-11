import { NextResponse } from 'next/server';
import { readJson, route, rpc, success } from '@/lib/api/http';
import { listingInput, searchInput } from '@/lib/api/validation';

export const GET = route(async (request: Request) => {
  const { page, limit, ...filters } = searchInput.parse(Object.fromEntries(new URL(request.url).searchParams));
  const result = await rpc('bhoomi_search', { filters, page_number: page, page_size: limit }, 'public');
  return NextResponse.json({ success: true, ...result, page, limit });
});

export const POST = route(async (request: Request) => {
  const payload = await readJson(request, listingInput);
  return success(await rpc('bhoomi_write_listing', { payload }), 201);
});
