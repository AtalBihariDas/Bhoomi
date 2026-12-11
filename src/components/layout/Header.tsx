'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, ChevronDown, Compass, House, LayoutDashboard, LogOut, MapPin, Plus, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '@/lib/auth/context';
import { TOP_INDIAN_CITIES } from '@/lib/data/indianCities';
import { Dropdown } from '@/components/ui/Dropdown';
import { Status } from '@/components/ui/primitives';

const discovery = [
  { label: 'Buy', href: '/properties?type=buy' },
  { label: 'Rent', href: '/properties?type=rent' },
  { label: 'Commercial', href: '/properties?category=commercial_office' },
  { label: 'Plots', href: '/properties?category=plot_land' },
];

const personas = [
  ['owner', 'Verified owner'],
  ['agent', 'Agent'],
  ['unverified', 'Unverified user'],
  ['moderator', 'Moderator'],
  ['admin', 'Administrator'],
] as const;

export function Header() {
  const { user, signOut, switchPersona } = useAuth();
  const pathname = usePathname();
  const isLister = pathname === '/dashboard' || pathname === '/list-property';

  const mobileLinks = [
    { label: 'Home', href: '/', icon: House, active: pathname === '/' },
    { label: 'Explore', href: '/properties', icon: Compass, active: pathname.startsWith('/properties') },
    { label: 'List', href: '/list-property', icon: Plus, active: pathname === '/list-property' },
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, active: pathname === '/dashboard' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-white">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 ui-button ui-button-primary">Skip to content</a>
      <div className="page-shell flex h-16 items-center justify-between gap-2 md:h-[72px]">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-xl font-bold tracking-tight text-[var(--heading)]">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--sage)] text-[var(--action)]">
            <Building2 aria-hidden="true" size={21} strokeWidth={1.7} />
          </span>
          Bhoomi
        </Link>

        <nav aria-label={isLister ? 'Lister navigation' : 'Customer navigation'} className="hidden items-center gap-1 lg:flex">
          {isLister ? (
            <>
              <Link href="/properties" className="ui-button ui-button-quiet">Explore</Link>
              <Link href="/dashboard" aria-current={pathname === '/dashboard' ? 'page' : undefined} className="ui-button ui-button-quiet">Dashboard</Link>
            </>
          ) : discovery.map((link) => (
            <Link key={link.href} href={link.href} className="ui-button ui-button-quiet">{link.label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden xl:block">
            <Dropdown label="Browse by city" trigger={<><MapPin size={17} aria-hidden="true" /> Cities <ChevronDown size={14} aria-hidden="true" /></>}>
              {(close) => (
                <>
                  <Link href="/properties" onClick={close} className="ui-menu-item font-semibold">All India</Link>
                  {TOP_INDIAN_CITIES.map((city) => (
                    <Link key={city.id} href={`/properties?city=${encodeURIComponent(city.name)}`} onClick={close} className="ui-menu-item">{city.name}</Link>
                  ))}
                </>
              )}
            </Dropdown>
          </div>
          <Link href={isLister ? '/properties' : '/list-property'} className="ui-button ui-button-primary hidden whitespace-nowrap sm:inline-flex">
            {isLister ? <Compass size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
            {isLister ? 'Find a property' : 'List a property'}
          </Link>
          {user ? (
            <Dropdown label="Account and demo roles" trigger={<><UserRound size={18} aria-hidden="true" /><ChevronDown size={14} aria-hidden="true" /></>}>
              {(close) => (
                <>
                  <div className="space-y-2 border-b border-[var(--border)] px-3 pb-3 pt-2">
                    <p className="break-words font-semibold text-[var(--heading)]">{user.full_name}</p>
                    <p className="break-all text-xs">{user.email}</p>
                    {user.phone_verified && <Status><ShieldCheck size={14} aria-hidden="true" /> Phone verified</Status>}
                  </div>
                  <Link href="/dashboard" onClick={close} className="ui-menu-item">Lister dashboard</Link>
                  <Link href="/auth/verify-phone" onClick={close} className="ui-menu-item">Phone verification</Link>
                  {(user.role === 'admin' || user.role === 'moderator') && <Link href="/admin" onClick={close} className="ui-menu-item">Administration</Link>}
                  <label className="block border-t border-[var(--border)] px-3 pb-2 pt-3 text-xs font-semibold">
                    Demo persona
                    <select
                      className="ui-field mt-1"
                      value={user.role === 'registered' ? 'unverified' : user.role}
                      onChange={(event) => {
                        const persona = personas.find(([id]) => id === event.target.value);
                        if (persona) switchPersona(persona[0]);
                      }}
                    >
                      <option value="" disabled>Select persona</option>
                      {personas.map(([id, name]) => <option value={id} key={id}>{name}</option>)}
                    </select>
                  </label>
                  <button type="button" onClick={() => { void signOut(); close(); }} className="ui-menu-item"><LogOut size={17} aria-hidden="true" /> Sign out</button>
                </>
              )}
            </Dropdown>
          ) : <Link href="/auth/login" className="ui-button ui-button-secondary">Sign in</Link>}
        </div>
      </div>
      <nav aria-label="Mobile navigation" className="mobile-dock fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[var(--border)] bg-white pt-1 lg:hidden">
        {mobileLinks.map(({ label, href, icon: Icon, active }) => (
          <Link href={href} key={href} aria-current={active ? 'page' : undefined} className={`mx-1 flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold ${active ? 'bg-[var(--sage)] text-[var(--action)]' : 'hover:bg-[var(--canvas)]'}`}>
            <Icon size={19} strokeWidth={1.75} aria-hidden="true" /> {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
