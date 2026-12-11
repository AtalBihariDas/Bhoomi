# Bhoomi

Bhoomi is a college real estate listing project for India. The same Google account can browse, save properties, message listers, and manage its own listings.

## Development setup

Use Node.js 22.13+ in the 22 series or Node.js 24+.

```sh
npm ci
cp .env.example .env.local
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --dry-run
npx supabase db push
```

Create a **Free** project at [Supabase](https://supabase.com/dashboard) before linking. Find the project reference in **Settings → General**. Use a fresh dedicated project. The CLI applies the SQL under `supabase/migrations` in order. The original demo seed is archived under `supabase/legacy`; leave it out of the migration run. On an existing database, test on a backed-up staging copy first. The migration replaces prototype grants and policies, renames `property_media` and `audit_logs`, and creates a private image bucket.

From **Connect** or **Settings → API Keys**, copy the project URL and **publishable** key into `.env.local`.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
BHOOMI_APP_URL=http://localhost:3000
```

No service-role key is required. The optional legacy Maps key is separate from Google sign-in. Leave it empty for list search and manual coordinates without Maps billing.

## Google OAuth

1. In [Google Cloud Console](https://console.cloud.google.com/), configure the OAuth consent screen and create a **Web application** OAuth client. For a college pilot, use testing mode and add the intended Google accounts as test users, or use an organization-only application if your institution supports that.
2. Set the authorized redirect URI to the exact address shown under **Supabase → Authentication → Sign In / Providers → Google**, typically `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`.
3. Save the Google client ID and secret in the Supabase provider settings, enable Google, and disable unused sign-in providers. Keep the Google secret out of GitHub and application environment files.
4. In **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` as a redirect URL. For deployment, set `BHOOMI_APP_URL` to the exact HTTPS origin and add its exact `/auth/callback` URL. Use that same origin in your browser.
5. Run `npm run dev` and sign in. Supabase registration creates a member profile. The application stores its PKCE session in HTTP-only cookies.

## Admin and optional class allowlist

After the designated administrator signs in once, run the following in the Supabase SQL Editor with approved addresses.

```sql
update public.profiles set role = 'admin' where email = 'admin-address@example.com';

insert into public.allowed_users(email) values
  ('admin-address@example.com'),
  ('classmate-address@example.com')
on conflict do nothing;

insert into public.system_settings(key, value)
values ('restrict_registration', 'true'::jsonb)
on conflict (key) do update set value = excluded.value;
```

Include administrators in the allowlist before enabling restrictions. To have Supabase reject an unlisted email before creating an Auth account, enable the **Before User Created** Auth hook and select `public.bhoomi_before_signup`. Database access enforces the allowlist even when the Auth hook is disabled. Set the setting to JSON `false` to reopen registration.

## Verify the project

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm audit
```

On a dedicated development database, run the transactional integration test and optional draft seed using a private connection string.

```sh
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/backend.sql
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -v owner_email='your-test-account@example.com' -f supabase/seed.sql
```

With Google configured, confirm the first sign-in creates a profile, a refresh restores the session, and sign-out blocks the dashboard, wizard, inbox, and member writes. With two member accounts and an admin, submit a listing with a photo and approve it. Confirm anonymous browsing exposes only published listings and approximate locations, another member cannot edit the listing, only conversation participants can reply, and records survive restarting Next.js. For restricted signup, test an unlisted account separately.

Monitor the published [Supabase Free plan limits](https://supabase.com/pricing), particularly storage and egress. Files are capped at 4 MB in the app. Remove abandoned uploads from the development project's Storage dashboard after checking they are unreferenced.

See [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) for phase history and verification results.
