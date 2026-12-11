import Link from 'next/link';
import { sessionProfile } from '@/lib/supabase/server';
import { EmptyState } from '@/components/ui/primitives';
import Inbox from '@/app/(lister)/inbox/Inbox';

export const metadata = {
  title: 'My Inquiries | Bhoomi',
  description: 'Track your property inquiries, conversations, and visit requests.',
};

export default async function CustomerInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string }>;
}) {
  const profile = await sessionProfile();

  if (!profile) {
    return (
      <div className="page-shell py-8">
        <EmptyState
          title="Sign in to view your inquiries"
          description="Send property inquiries, schedule visits, and message owners or agents from one place."
          action={
            <div className="flex flex-wrap gap-3">
              <Link href="/auth/login?next=%2Finquiries" className="ui-button ui-button-primary">
                Sign in with Google
              </Link>
              <Link href="/properties" className="ui-button ui-button-secondary">
                Browse properties
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return <Inbox userId={profile.id} initialThread={(await searchParams).thread} />;
}
