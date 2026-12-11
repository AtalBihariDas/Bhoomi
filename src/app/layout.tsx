import type { Metadata, Viewport } from 'next';
import './globals.css';
import { sessionProfile } from '@/lib/supabase/server';
import { AuthProvider } from '@/lib/auth/context';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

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
  const profile = await sessionProfile();
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <AuthProvider profile={profile}>
          <Header />
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
