import { redirect } from 'next/navigation';
import { sessionProfile } from '@/lib/supabase/server';

export async function requirePage(path: string, staff = false) {
  const profile = await sessionProfile();
  if (!profile) redirect('/auth/login?next=' + encodeURIComponent(path));
  if (staff && profile.role !== 'admin' && profile.role !== 'moderator') redirect('/properties');
  return profile;
}
