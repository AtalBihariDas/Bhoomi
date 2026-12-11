'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import {
  Building2,
  Inbox,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  UserRound,
} from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';

const listerLinks = [
  { label: 'Dashboard', short: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My Properties', short: 'Properties', href: '/my-properties', icon: Building2 },
  { label: 'Post Property', short: 'Post', href: '/list-property', icon: PlusCircle },
  { label: 'Inbox', short: 'Inbox', href: '/inbox', icon: Inbox },
  { label: 'Profile', short: 'Profile', href: '/lister/profile', icon: UserRound },
];

export function ListerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <Header forcedMode="lister" />
      <div className="page-shell flex w-full flex-1 gap-6 pt-5">
        <aside
          aria-label="Lister workspace sidebar"
          className={`hidden shrink-0 lg:block ${collapsed ? 'w-16' : 'w-60'} transition-all duration-150`}
        >
          <div className="ui-card sticky top-24 space-y-2 p-2.5">
            <div className="flex items-center justify-between px-1.5 py-1">
              {!collapsed && (
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Lister Workspace
                </span>
              )}
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="ui-button ui-button-quiet !min-h-8 !px-2"
              >
                {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
              </button>
            </div>

            <nav aria-label="Lister sidebar links" className="space-y-1">
              {listerLinks.map(({ label, href, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed ? label : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[var(--sage)] font-semibold text-[var(--action)]'
                        : 'text-[var(--body)] hover:bg-[var(--canvas)] hover:text-[var(--heading)]'
                    }`}
                  >
                    <Icon size={18} className="shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </Link>
                );
              })}
            </nav>

            {!collapsed && (
              <div className="border-t border-[var(--border)] pt-2">
                <Link href="/list-property" className="ui-button ui-button-primary w-full justify-center">
                  <PlusCircle size={16} aria-hidden="true" /> Post New Property
                </Link>
              </div>
            )}
          </div>
        </aside>

        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
          {children}
        </main>
      </div>
      <Footer />

      <nav
        aria-label="Lister mobile navigation"
        className="mobile-dock fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border)] bg-white pt-1 lg:hidden"
      >
        {listerLinks.map(({ short, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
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
              <span className="truncate">{short}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
