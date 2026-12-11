import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { appOrigin, supabaseConfig } from './config';
import type { UserProfile } from '@/types';

export const serverSupabase = cache(async () => {
  const store = await cookies();
  const config = supabaseConfig();
  if (!config) return null;

  return createServerClient(config.url, config.key, {
    cookieOptions: { httpOnly: true, secure: appOrigin().startsWith('https:'), sameSite: 'lax' },
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        try {
          values.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server components are read-only. The request proxy refreshes their cookies.
        }
      },
    },
  });
});

export const sessionProfile = cache(async (): Promise<UserProfile | null> => {
  const db = await serverSupabase();
  if (!db) return null;
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) return null;

  const { data, error: profileError } = await db.rpc('bhoomi_profile');
  if (profileError || !data || data.id !== user.id) return null;
  return data as UserProfile;
});
