import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import './globals.css';
import { sessionProfile } from '@/lib/supabase/server';
import { AuthProvider } from '@/lib/auth/context';
import { CompareProvider } from '@/lib/compare/context';
import { ModeProvider, type AppMode } from '@/lib/mode/context';

export const metadata: Metadata = {
  title: 'Bhoomi | Find and list property in India',
  description:
    'Browse residential and commercial property by city, budget and listing type.',
};

export const viewport: Viewport = { viewportFit: 'cover' };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [profile, cookieStore] = await Promise.all([sessionProfile(), cookies()]);
  const modeCookie = cookieStore.get('bhoomi_mode')?.value;
  const initialMode: AppMode = modeCookie === 'lister' ? 'lister' : 'customer';

  return (
    <html lang="en">
      <body>
        <AuthProvider key={profile?.id ?? 'guest'} profile={profile}>
          <CompareProvider>
            <ModeProvider initialMode={initialMode}>{children}</ModeProvider>
          </CompareProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
