import { NextRequest, NextResponse } from 'next/server';
import { appOrigin } from '@/lib/supabase/config';
import { serverSupabase } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const origin = appOrigin();
  if (request.headers.get('origin') !== origin) return new NextResponse('Invalid origin', { status: 403 });
  const db = await serverSupabase();
  const result = await db?.auth.signOut({ scope: 'local' });
  return NextResponse.redirect(new URL(result?.error ? '/auth/login?error=logout' : '/', origin), 303);
}
