import { NextRequest, NextResponse } from 'next/server';
import { appOrigin } from '@/lib/supabase/config';
import { serverSupabase } from '@/lib/supabase/server';
import { safeReturnPath } from '@/lib/auth/paths';

export async function POST(request: NextRequest) {
  const origin = appOrigin();
  if (request.headers.get('origin') !== origin) return new NextResponse('Invalid origin', { status: 403 });
  const form = await request.formData();
  const callback = new URL('/auth/callback', origin);
  const db = await serverSupabase();
  const response = await db?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback.href } });
  const redirect = NextResponse.redirect(response?.data.url ?? new URL('/auth/login?error=unavailable', origin), 303);
  if (response?.data.url) {
    redirect.cookies.set('bhoomi-return', safeReturnPath(String(form.get('next') ?? '')), {
      path: '/auth/callback', httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https:'), maxAge: 600,
    });
  }
  return redirect;
}
