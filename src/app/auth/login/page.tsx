import Link from 'next/link';
import { safeReturnPath } from '@/lib/auth/paths';
import { sessionProfile } from '@/lib/supabase/server';
import { supabaseConfig } from '@/lib/supabase/config';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const profile = await sessionProfile();
  const next = safeReturnPath(params.next ?? null);
  const message = !supabaseConfig() ? 'Sign-in is unavailable until the site administrator configures Supabase.'
    : params.error === 'access' ? 'This account does not have access to Bhoomi.'
    : params.error === 'logout' ? 'Sign-out could not be confirmed. Try again.'
    : params.error ? 'Google sign-in could not be completed. Please try again.' : null;

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="ui-card space-y-5 p-6">
        <h1 className="section-title">{profile ? 'Your Bhoomi account' : 'Sign in to Bhoomi'}</h1>
        {message && <p role="alert">{message}</p>}
        {profile ? <>
          <p>Signed in as {profile.email}.</p>
          <Link href={next} className="ui-button ui-button-primary">Continue</Link>
          <form action="/auth/logout" method="post"><button className="ui-button ui-button-secondary">Sign out</button></form>
        </> : <form action="/auth/google" method="post">
          <input type="hidden" name="next" value={next} />
          <button className="ui-button ui-button-primary w-full" disabled={!supabaseConfig()}>Continue with Google</button>
        </form>}
      </div>
    </div>
  );
}
