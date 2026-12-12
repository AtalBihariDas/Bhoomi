# Bhoomi

Bhoomi is a college real estate listing project for India. The same Google account can browse, save properties, message listers, and manage its own listings.

## Development setup

Use Node.js 22.13+ in the 22 series or Node.js 24+.

```sh
npm ci
(umask 077; cp .env.example .env.local)
chmod 600 .env.local
```

Fill in `.env.local` with the values below and run `npm run dev`. Teammates using the existing development database can start the app as soon as they have the project URL and publishable key.

For a newly provisioned development database, use the Supabase CLI. Review the linked project and dry run before applying migrations.

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --dry-run
npx supabase db push
npx supabase migration list
```

Create a **Free** project at [Supabase](https://supabase.com/dashboard) before linking. Find the project reference in **Settings → General**. Use a fresh dedicated project. The CLI applies versions `001` through `013` in order. Version `004` is intentionally a no-op. Check that `supabase migration list` reports all thirteen versions as applied remotely. The original demo seed is archived under `supabase/legacy`; leave it out of the migration run. On an existing database, test on a backed-up staging copy first. The migration replaces prototype grants and policies, renames `property_media` and `audit_logs`, and creates a private image bucket.

Get the **Project URL** from the project's **Connect** dialog. Get the **Publishable key** there or under **Project Settings → API Keys → Publishable key**. It starts with `sb_publishable_`. Use the HTTPS API URL, not the PostgreSQL connection string. Copy these two values into `.env.local`, which Git ignores. The database password is only for CLI/database administration and the Google client secret belongs in the provider dashboard.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
BHOOMI_APP_URL=http://localhost:3000
```

No service-role key is required. The app uses Leaflet and OpenStreetMap without a Maps billing account.

## Property tools

Open **Property Tools** from Customer Mode or use the calculator links on a property detail, comparison or listing wizard. Comparisons hold up to three public listings. Saved selections contain listing IDs in the current browser, and shared comparison URLs open independently of those selections.

EMI and affordability inputs stay in the browser. **Find properties within my budget** passes only the derived filter values to Explore. A rental budget uses a monthly equivalent of the advertised base price, with the deposit cap applied separately. Bills and other housing costs can be entered in the calculator. For EMI exports, choose the annual or monthly schedule, then select **Print / Save PDF** and choose your browser’s PDF destination.

Deploy `013_phase8_property_tools.sql` before releasing Phase 8. It recalculates the stored square-metre value, preserves the original area and convention, and enables normalized area filtering and comparison lookup. PostgreSQL rebuilds the generated area column inside a transaction. Back up an existing database and test the migration on a separate development project before pushing to the hosted database. Local area factors and references are listed at `/land-area-sources`.

### Updating an existing hosted database

Use the existing Supabase project and check its migration history. For a Free project, create a manual PostgreSQL backup before applying pending migrations. In the project's **Connect** dialog, use the **Session pooler** host and username. Run the following from a trusted terminal with a PostgreSQL client that matches or exceeds the server major version. Replace the host placeholder with the value from the Connect dialog. PostgreSQL prompts for the database password.

```sh
umask 077
PGSSLMODE=verify-full PGSSLROOTCERT=system pg_dump \
  --host=YOUR_SESSION_POOLER_HOST --port=5432 --username=postgres.YOUR_PROJECT_REF \
  --dbname=postgres --password --format=custom --file=bhoomi-before-upgrade.dump
pg_restore --list bhoomi-before-upgrade.dump > bhoomi-before-upgrade.manifest
```

Keep the archive and manifest outside the repository in private storage. Validate the archive on an isolated local PostgreSQL instance before relying on it for recovery. The SQL backup covers database contents, including Storage metadata. Stored image objects require a separate backup if they are part of the recovery scope. Review `supabase migration list` and `supabase db push --dry-run` before applying migrations to the linked project, then confirm the remote history again.

## Maps and address lookup

The default map uses standard OpenStreetMap tiles and visible contributor attribution. For a different tile provider, configure `NEXT_PUBLIC_MAP_TILE_URL` and its matching `NEXT_PUBLIC_MAP_ATTRIBUTION`. Follow the provider's terms and limits.

Apply migration `012_phase7_maps.sql` before enabling nearby search and address lookup on a shared deployment. Near Me uses approximate coordinates to search the full result set before pagination. Radius and viewport filtering use the same rounded listing coordinates as the public map.

Address lookup is optional. Set `NOMINATIM_CONTACT_EMAIL` to a monitored address and `BHOOMI_APP_URL` to the deployed site origin to enable it. The signed-in listing wizard searches on an explicit Find action, with identification, an application-wide database rate limit, and a bounded result cache. Use public locality names or landmarks. Manual pin placement and coordinate entry work without lookup. The operator can switch geocoders with `NOMINATIM_SEARCH_URL` or disable lookup by leaving the contact blank.

- [Leaflet license](https://github.com/Leaflet/Leaflet/blob/main/LICENSE)
- [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
- [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)

## Google OAuth

1. In [Google Cloud Console](https://console.cloud.google.com/), configure the OAuth consent screen under **Google Auth Platform → Branding** and **Audience**, then use **Clients → Create Client → Web application**. For a college pilot, use testing mode and add the intended Google accounts as test users, or use an organization-only application if your institution supports that.
2. Set the authorized redirect URI to the exact address shown under **Supabase → Authentication → Sign In / Providers → Google**, typically `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`.
3. Save the Google client ID and secret in the Supabase provider settings, enable Google, and disable unused sign-in providers. Keep the Google secret out of GitHub and application environment files.
4. In **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` as a redirect URL. For deployment, set `BHOOMI_APP_URL` to the exact HTTPS origin and add its exact `/auth/callback` URL. Use that same origin in your browser. The Google client points to the Supabase callback; the app callback is registered in Supabase. This server-side flow does not need a Google Authorized JavaScript origin. For a private Cloud preview, use the owner-only preview origin and its exact `/auth/callback` with the same `BHOOMI_APP_URL`.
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

## Teammate setup

Each teammate can use their own free project by following the database and Google setup, or use the team's development Project URL and publishable key in a private local `.env.local`. Team members need their Google addresses added to the OAuth test audience while the Google app is in Testing. If the Supabase allowlist is enabled, also add them to `allowed_users`. Invite teammates to the Supabase organization separately if they need dashboard or migration access.

## Free hosting preparation

Use the existing Supabase Free project. Bhoomi’s non-commercial college project can use Vercel Hobby subject to the published eligibility and usage limits. Review those limits and the OpenStreetMap tile policy before sharing the deployment. Keep usage within the free plans. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Supabase Free plan](https://supabase.com/pricing) · [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/)

1. Import the GitHub repository into the hosting dashboard as a Next.js project. Use Node.js 24 and the install command `npm ci`. Set the build command to `npm run build -- --webpack`.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `BHOOMI_APP_URL` for the deployment. The last value must be the exact HTTPS origin for that environment, without a path. Publishable configuration can be entered in the host’s settings. Keep database and OAuth credentials in the tools that administer them.
3. Check Supabase’s migration history through `013`. The existing Bhoomi project already has these migrations. For a new deployment origin, keep the existing redirect allowlist entries and add `https://YOUR_DEPLOYMENT_HOST/auth/callback`. The Google Cloud OAuth redirect remains the existing Supabase provider callback.
4. Open the deployed home, Explore, Tools, and sign-in pages. Complete the hosted acceptance checklist with approved test accounts before sharing the deployment. Document the verified URL and deployment commit in the release PR. If the application build must be rolled back, redeploy the previous Git revision using the existing database.

## Verify the project

```sh
npm run lint
npm run typecheck
npm test
npm run build -- --webpack
npm audit
```

To run browser checks with synthetic accounts, install a local Chromium through Playwright and run the suite. The runner starts Bhoomi and the fixture on loopback ports. It uses the fixture for listing and account data.

```sh
npx playwright-core install chromium
npm run test:e2e
npm run test:e2e -- --production
```

Use `BHOOMI_CHROMIUM_PATH` to select an installed Chromium or `BHOOMI_E2E_PORT` if port 3410 is in use. Run production mode in a separate checkout or stop any app instance using that checkout’s `.next` build. The suite covers mobile through 4K, keyboard entry, page landmarks, axe checks, protected routes, response headers, comparison, favourites, inbox and administration. Hosted Google OAuth and populated browser acceptance have their own checklist below.

On Windows environments where PowerShell script execution is restricted or where Turbopack cannot create `.next/node_modules` junction points or loopback worker IPC connections (`os error 5` / `connect EACCES 127.0.0.1`), use `npm.cmd` / `npx.cmd` with Next.js's built-in Webpack flag:

```powershell
npx.cmd next dev --webpack --hostname 127.0.0.1 --port 3000
npx.cmd next build --webpack
```

On a dedicated development database, run the transactional integration test and optional draft seed using a private connection string.

```sh
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/backend.sql
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -v owner_email='your-test-account@example.com' -f supabase/seed.sql
```

### Hosted acceptance checklist

1. Use Member A and Member B in separate browser profiles. As A, sign in with Google. In Supabase **Authentication → Users** and **Table Editor → profiles**, confirm the IDs match and the role is `registered`. Reload and reopen Bhoomi in the same browser to confirm session restoration.
2. As A, create a fictional listing and upload a JPEG, PNG, or WebP up to 4 MB. Verify the listing appears in A's dashboard and the object exists in the private `property-images` bucket. Before moderation, anonymous search and the public listing page should omit the listing and its photo.
3. Sign in as an administrator and review the listing from **Administration**. Approve it. Confirm the customer view shows the photo and approximate location without the private address or exact coordinates. Confirm B cannot edit A's listing.
4. As B, send an inquiry. As A, open **Messages** and verify the inquiry and notification, mark it read, and reply. As B, confirm the reply and notification. An unrelated account should be unable to read the conversation.
5. Restart the Next.js process and reopen both views. Confirm the listing, photo, thread, message and notification state still exist. Sign out and verify the dashboard, wizard and inbox redirect to sign-in. If restricted signup is enabled, test an unlisted account separately.

The SQL integration suite exercises the database directly. A passing local suite does not verify the hosted Google OAuth exchange, cookies, or the real Storage transfer.

Monitor the published [Supabase Free plan limits](https://supabase.com/pricing), particularly storage and egress. At verification time the Free plan listed 500 MB of database storage, 1 GB of file storage, 5 GB of egress, and 50,000 monthly active users. Files are capped at 4 MB in the app. Remove abandoned uploads from the development project's Storage dashboard after checking they are unreferenced.

See [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) for phase history and verification results.
