'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Building2,
  ChevronDown,
  Compass,
  LogOut,
  MapPin,
  Plus,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/context';
import { useMode, type AppMode } from '@/lib/mode/context';
import { TOP_INDIAN_CITIES } from '@/lib/data/indianCities';
import { Dropdown } from '@/components/ui/Dropdown';

const customerNav = [
  { label: 'Home', href: '/' },
  { label: 'Explore', href: '/properties' },
  { label: 'Saved Properties', href: '/saved' },
  { label: 'Property Tools', href: '/tools' },
  { label: 'Inquiries', href: '/inquiries' },
];

const listerNav = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'My Properties', href: '/my-properties' },
  { label: 'Post Property', href: '/list-property' },
  { label: 'Inbox', href: '/inbox' },
  { label: 'Profile', href: '/lister/profile' },
];

export function Header({ forcedMode }: { forcedMode?: AppMode }) {
  const { user, unreadNotifications } = useAuth();
  const { mode: contextMode, setMode } = useMode();
  const pathname = usePathname();
  const mode = forcedMode ?? contextMode;
  const isLister = mode === 'lister';
  const navLinks = isLister ? listerNav : customerNav;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 ui-button ui-button-primary"
      >
        Skip to content
      </a>
      <div className="page-shell flex h-16 items-center justify-between gap-2 md:h-[72px]">
        <Link
          href={isLister ? '/dashboard' : '/'}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-lg font-bold tracking-tight sm:gap-2 sm:text-xl text-[var(--heading)]"
        >
          <span className="grid h-8 w-8 place-items-center sm:h-10 sm:w-10 rounded-xl bg-[var(--sage)] text-[var(--action)]">
            <Building2 aria-hidden="true" size={21} strokeWidth={1.7} />
          </span>
          Bhoomi
        </Link>

        <nav
          aria-label={isLister ? 'Lister navigation' : 'Customer navigation'}
          className="hidden items-center gap-1 lg:flex"
        >
          {navLinks.map((link) => {
            const active =
              link.href === '/'
                ? pathname === '/'
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`ui-button whitespace-nowrap !px-3 ${
                  active ? 'bg-[var(--sage)] text-[var(--action)]' : 'ui-button-quiet'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {!isLister && (
            <div className="hidden xl:block">
              <Dropdown
                label="Browse by city"
                trigger={
                  <>
                    <MapPin size={17} aria-hidden="true" /> Cities <ChevronDown size={14} aria-hidden="true" />
                  </>
                }
              >
                {(close) => (
                  <>
                    <Link href="/properties" onClick={close} className="ui-menu-item font-semibold">
                      All India
                    </Link>
                    {TOP_INDIAN_CITIES.map((city) => (
                      <Link
                        key={city.id}
                        href={`/properties?city=${encodeURIComponent(city.name)}`}
                        onClick={close}
                        className="ui-menu-item"
                      >
                        {city.name}
                      </Link>
                    ))}
                  </>
                )}
              </Dropdown>
            </div>
          )}

          {/* Always-accessible Interface Switcher */}
          <div
            role="group"
            aria-label="Interface mode switcher"
            className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-0.5"
          >
            <Link
              href="/properties"
              onClick={() => setMode('customer')}
              aria-current={!isLister ? 'true' : undefined}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                !isLister
                  ? 'bg-white text-[var(--action)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--heading)]'
              }`}
            >
              <Compass size={15} aria-hidden="true" className="hidden sm:inline" />
              <span className="sm:hidden" aria-hidden="true">Find</span>
              <span className="sr-only whitespace-nowrap sm:not-sr-only">Find a Property</span>
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setMode('lister')}
              aria-current={isLister ? 'true' : undefined}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                isLister
                  ? 'bg-white text-[var(--action)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--heading)]'
              }`}
            >
              <Plus size={15} aria-hidden="true" className="hidden sm:inline" />
              <span className="sm:hidden" aria-hidden="true">List</span>
              <span className="sr-only whitespace-nowrap sm:not-sr-only">List a Property</span>
            </Link>
          </div>

          {user && (
            <Link
              href={isLister ? '/inbox' : '/inquiries'}
              aria-label={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ''}`}
              className="ui-button ui-button-quiet relative !px-2.5"
            >
              <Bell size={18} aria-hidden="true" />
              {unreadNotifications > 0 && (
                <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--action)] px-1 text-[10px] font-bold text-white">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <Dropdown
              label="Account"
              trigger={
                <>
                  <UserRound size={18} aria-hidden="true" />
                  <ChevronDown size={14} aria-hidden="true" className="hidden sm:inline" />
                </>
              }
            >
              {(close) => (
                <>
                  <div className="space-y-1 border-b border-[var(--border)] px-3 pb-3 pt-2">
                    <p className="break-words font-semibold text-[var(--heading)]">{user.full_name}</p>
                    <p className="break-all text-xs">{user.email}</p>
                  </div>
                  <Link href="/account" onClick={close} className="ui-menu-item">
                    Profile & settings
                  </Link>
                  <Link href="/saved" onClick={() => { setMode('customer'); close(); }} className="ui-menu-item">
                    Saved properties
                  </Link>
                  <Link href="/inquiries" onClick={() => { setMode('customer'); close(); }} className="ui-menu-item">
                    My inquiries
                  </Link>
                  <Link href="/dashboard" onClick={() => { setMode('lister'); close(); }} className="ui-menu-item">
                    Lister workspace
                  </Link>
                  <Link href="/inbox" onClick={() => { setMode('lister'); close(); }} className="ui-menu-item">
                    Lister inbox
                  </Link>
                  {(user.role === 'admin' || user.role === 'moderator') && (
                    <Link href="/admin" onClick={close} className="ui-menu-item">
                      Administration
                    </Link>
                  )}
                  <form
                    action="/auth/logout"
                    method="post"
                    onSubmit={() => {
                      try {
                        for (let i = window.localStorage.length - 1; i >= 0; i--) {
                          const key = window.localStorage.key(i);
                          if (key && key.startsWith('bhoomi:listing-draft:')) {
                            window.localStorage.removeItem(key);
                          }
                        }
                      } catch {
                        // Ignore storage access errors.
                      }
                    }}
                  >
                    <button type="submit" className="ui-menu-item">
                      <LogOut size={17} aria-hidden="true" /> Sign out
                    </button>
                  </form>
                </>
              )}
            </Dropdown>
          ) : (
            <Link href="/auth/login" className="ui-button ui-button-secondary !px-3">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
