import 'server-only';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { appOrigin } from '@/lib/supabase/config';
import { serverSupabase, sessionProfile } from '@/lib/supabase/server';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export function success(data: unknown, status = 200) {
  return NextResponse.json({ success: true, data }, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function route<T extends unknown[]>(handler: (...args: T) => Promise<Response>) {
  return async (...args: T) => {
    try {
      const request = args[0];
      if (request instanceof Request && !['GET','HEAD'].includes(request.method)) {
        const origin = request.headers.get('origin');
        if (origin && origin !== appOrigin()) throw new ApiError(403, 'Invalid request origin.');
      }
      return await handler(...args);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : error instanceof z.ZodError ? 400 : 500;
      const message = error instanceof ApiError ? error.message : error instanceof z.ZodError
        ? 'Check the submitted values and try again.' : 'The request could not be completed.';
      return NextResponse.json({ success: false, error: message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
    }
  };
}

export async function readJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    throw new ApiError(415, 'Expected JSON.');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, 'Request body is required.');
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 32768) {
        await reader.cancel();
        throw new ApiError(413, 'Request body is too large.');
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }

  let value: unknown;
  try { value = JSON.parse(text); }
  catch { throw new ApiError(400, 'Malformed JSON.'); }
  return schema.parse(value);
}

export async function database(access: 'public' | 'member' | 'staff' | 'admin' = 'public') {
  const db = await serverSupabase();
  if (!db) throw new ApiError(503, 'Bhoomi is waiting for its database configuration.');
  if (access !== 'public') {
    const profile = await sessionProfile();
    if (!profile) throw new ApiError(401, 'Sign in with an approved account to continue.');
    if ((access === 'staff' && !['admin','moderator'].includes(profile.role)) ||
      (access === 'admin' && profile.role !== 'admin')) throw new ApiError(403, 'This action is restricted.');
  }
  return db;
}

export function queryResult<T>({ data, error }: { data: T; error: { code?: string } | null }): T {
  if (!error) return data;
  switch (error.code) {
    case 'PT429': throw new ApiError(429, 'Too many requests. Please try again in a minute.');
    case 'PT409': case '23505': throw new ApiError(409, 'This action conflicts with the current record.');
    case '42501': throw new ApiError(403, 'You do not have permission to perform this action.');
    case '22023': case '22P02': case '23514': case '23502': case '22001': case '22003':
      throw new ApiError(400, 'Check the submitted values and try again.');
    default: throw new ApiError(500, 'The database request could not be completed.');
  }
}

export async function rpc(name: string, args: Record<string, unknown> = {}, access: Parameters<typeof database>[0] = 'member') {
  const db = await database(access);
  return queryResult(await db.rpc(name, args));
}

export function found<T>(value: T | null | false): T {
  if (value === null || value === false) throw new ApiError(404, 'Record not found.');
  return value;
}
