import Link from 'next/link';
import { Building2 } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-14 border-t border-[var(--border)] bg-[var(--sage)]">
      <div className="page-shell flex flex-col gap-5 py-7 text-sm sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[var(--heading)]">
          <Building2 size={20} strokeWidth={1.7} aria-hidden="true" /> Bhoomi
        </Link>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-4">
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/properties">Explore listings</Link>
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/list-property">List a property</Link>
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/dashboard">Dashboard</Link>
        </nav>
      </div>
    </footer>
  );
}
