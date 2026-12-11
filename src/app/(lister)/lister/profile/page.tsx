import Link from 'next/link';
import { requirePage } from '@/lib/auth/require-page';
import ContactForm from '@/app/(customer)/account/ContactForm';

export const metadata = {
  title: 'Lister Profile | Bhoomi',
  description: 'Manage your shared Bhoomi account and contact details.',
};

export default async function ListerProfilePage() {
  const profile = await requirePage('/lister/profile');

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="section-title">Lister Profile</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Your profile is shared across Customer and Property Lister modes.
        </p>
      </div>
      <div className="ui-card max-w-lg space-y-4 p-6">
        <p className="text-sm font-medium text-[var(--heading)]">{profile.email}</p>
        <ContactForm currentName={profile.full_name} currentPhone={profile.phone ?? ''} />
        <div className="border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
          Role: <span className="font-semibold uppercase">{profile.role}</span> •{' '}
          <Link href="/account" className="font-semibold text-[var(--action)] hover:underline">
            Open in Customer Mode
          </Link>
        </div>
      </div>
    </div>
  );
}
