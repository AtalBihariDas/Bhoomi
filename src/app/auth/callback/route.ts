import { NextRequest, NextResponse } from 'next/server';
import { appOrigin } from '@/lib/supabase/config';
import { serverSupabase } from '@/lib/supabase/server';
import { safeReturnPath } from '@/lib/auth/paths';

export async function GET(request: NextRequest) {
  const origin = appOrigin();
  const db = await serverSupabase();
  const code = request.nextUrl.searchParams.get('code');
  if (db && code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) {
      const result = await db.rpc('bhoomi_profile');
      if (result.data && !result.error) {
        const path = safeReturnPath(request.cookies.get('bhoomi-return')?.value ?? null);
        const redirect = NextResponse.redirect(new URL(path, origin));
        redirect.cookies.set('bhoomi-return', '', { path:'/auth/callback', maxAge:0 });
        return redirect;
      }
      await db.auth.signOut({ scope: 'local' });
      return NextResponse.redirect(new URL('/auth/login?error=access', origin));
    }
  }
  return NextResponse.redirect(new URL('/auth/login?error=signin', origin));
}
