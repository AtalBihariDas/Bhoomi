import { requirePage } from '@/lib/auth/require-page';
import Inbox from './Inbox';

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ thread?: string }> }) {
  const profile = await requirePage('/inbox');
  return <Inbox userId={profile.id} initialThread={(await searchParams).thread} />;
}
