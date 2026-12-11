'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calculator, Compass, Heart, House, MessageSquare } from 'lucide-react';
import type { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { CompareBar } from '@/components/property/CompareBar';

const mobileLinks = [
  { label: 'Home', href: '/', icon: House },
  { label: 'Explore', href: '/properties', icon: Compass },
  { label: 'Saved', href: '/saved', icon: Heart },
  { label: 'Tools', href: '/tools', icon: Calculator },
  { label: 'Inquiries', href: '/inquiries', icon: MessageSquare },
];

export function CustomerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <Header forcedMode="customer" />
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
        {children}
      </main>
      <CompareBar />
      <Footer />
      <nav
        aria-label="Customer mobile navigation"
        className="mobile-dock fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border)] bg-white pt-1 lg:hidden"
      >
        {mobileLinks.map(({ label, href, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              href={href}
              key={href}
              aria-current={active ? 'page' : undefined}
              className={`mx-0.5 flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold ${
                active ? 'bg-[var(--sage)] text-[var(--action)]' : 'hover:bg-[var(--canvas)]'
              }`}
            >
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
