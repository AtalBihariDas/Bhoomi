import { NextResponse } from 'next/server';

export function proxy() {
  if (process.env.NODE_ENV === 'development' || process.env.BHOOMI_ENABLE_LOCAL_DEMO === 'true') {
    return NextResponse.next();
  }

  return new NextResponse('This Bhoomi prototype is disabled in production.', { status: 503 });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
