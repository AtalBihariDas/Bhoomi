# Phase 10 release runbook

Bhoomi uses Next.js server routes and Supabase Auth, Postgres and Storage. Use a server-capable host. Vercel Hobby is suitable for an eligible personal, non-commercial college project. Use a personal Hobby project and keep the existing Supabase Free project. Check both providers’ limits before sharing the app. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Supabase pricing](https://supabase.com/pricing)

## Create an independent acceptance deployment

1. Sign in to Vercel with the GitHub account that can access `AtalBihariDas/Bhoomi`. From the personal **Hobby** dashboard, select **Add New → Project**, install or authorize the Vercel GitHub integration for Bhoomi, and select **Import**. Use a separate Hobby project if an existing Vercel project serves a live site that should stay on its current revision.
2. Choose the Next.js framework preset and the repository root. Set **Node.js Version** to 24.x in the project’s build settings. Use `npm ci` as the install command and `npm run build -- --webpack` as the build command.
3. Copy the assigned stable HTTPS production origin from **Settings → Domains**. In **Settings → Environment Variables**, configure the **Production** environment as shown below. Copy the existing project URL and **Publishable key** from the Supabase **Connect** dialog. If the first import built before these values were configured, create a fresh deployment after saving them. Keep database URLs, service-role keys, Google client secrets and .env files out of the host’s app configuration and Git.
4. On the Vercel project’s **Deployments** page select **Create Deployment** and enter the current commit SHA shown on [PR #14](https://github.com/AtalBihariDas/Bhoomi/pull/14). If the dashboard builds it as a Preview, open the deployment’s menu and select **Promote to Production**. Promotion uses the separate Production environment configuration. Verify the final Ready deployment displays the intended Git SHA. Deploying the acceptance project does not require merging the GitHub PR.
5. Open the stable production domain in a signed-out browser. On a new acceptance project, **Settings → Deployment Protection → Standard Protection** allows the production domain to be reached while previews stay protected. Keep the existing settings of any unrelated deployment. After acceptance and merge, use **Settings → Environments → Production → Branch Tracking** to confirm `main` tracks future releases. [Deploy from Git](https://vercel.com/docs/git) · [Promotion](https://vercel.com/docs/deployments/promoting-a-deployment) · [Deployment Protection](https://vercel.com/docs/deployment-protection)

| Production variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://izxsxuravprkzofvsobd.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Existing publishable key from Supabase Connect |
| `BHOOMI_APP_URL` | Exact stable Vercel HTTPS origin, without a path or trailing slash |

## Add the app redirect in Supabase

In the existing Bhoomi project, open **Authentication → URL Configuration → Redirect URLs → Add URL**. Add the production origin followed by `/auth/callback`. For example, if Vercel assigns `https://example-project.vercel.app`, the entry is `https://example-project.vercel.app/auth/callback`. Keep the current Site URL and redirect entries. Register the actual assigned domain and use that domain throughout acceptance.

The Google Cloud OAuth client continues to use the existing authorized redirect URI:

```text
https://izxsxuravprkzofvsobd.supabase.co/auth/v1/callback
```

Confirm the Google test audience and optional class allowlist include the approved tester accounts. Keep the existing Supabase migration history 001–013 intact. [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)

## Preview for PR #14

In Vercel **Bhoomi → Deployments → Create Deployment**, select `phase-10/release-readiness` or enter the current PR head SHA. Verify the Preview deployment is **Ready** and has that SHA. Copy its branch domain from the deployment details. If the branch domain is stable and reachable for the approved testers, scope `BHOOMI_APP_URL` to that exact HTTPS origin under **Settings → Environment Variables → Preview** for this Git branch. Ensure the existing Supabase project URL and publishable key are set for that preview environment, then redeploy the same revision.

Add the exact preview origin plus `/auth/callback` under Supabase **Authentication → URL Configuration → Redirect URLs**. For example, the callback for `https://example-preview.vercel.app` is `https://example-preview.vercel.app/auth/callback`. Keep the production Site URL and the production and localhost redirect entries. Google’s OAuth client continues to use the existing Supabase callback. Use one verified preview domain throughout the test. If Vercel Authentication restricts the preview, approved testers can sign into Vercel or use a separate Hobby acceptance project with a reachable stable production domain.

For build warnings, open **Bhoomi → Deployments → the relevant deployment → Build Logs**. Capture the warning lines together with the displayed Git revision. Omit credentials and unrelated project data.

## Hosted release gate

Record the deployment URL, Git SHA, date and result of each check in [PR #14](https://github.com/AtalBihariDas/Bhoomi/pull/14). Use clearly labeled fictional test listings and approved Google accounts.

| Check | Required evidence | Status |
| --- | --- | --- |
| Hosted Google sign-in | Complete OAuth, reload to confirm the session, then verify logout and protected routes | Owner confirmed on production. Phase 10 preview pending. |
| Listing and image upload | Post a fictional listing, upload a supported image, and confirm the draft and private image are inaccessible to guests | Pending |
| Moderation and discovery | Approve with an authorized moderator, then verify search, filters, and publication of the listing and image | Pending |
| Messages and notifications | Send an inquiry from a second account, reply, mark the notification read and confirm the unread count updates | Pending |
| Maps and calculators | Check approximate map markers and directions, compare published listings, and check EMI, affordability and area conversion | Pending |

Once hosted checks pass, mark the draft ready, check GitHub’s applicable requirements, merge and synchronize `main`. If a deployment must be rolled back, use the prior verified application deployment with the existing database.

Use a unique title prefix such as `BHOOMI-QA-<date>` and keep the IDs of every generated listing, conversation and image. Test ordinary permissions with an approved non-staff account, and use a separate authorized admin session for moderation. Confirm the ordinary account cannot open Administration or edit another user’s listing. Afterward, remove test favourites and archive the synthetic listings so they leave public results. Verify that only the recorded test fixtures enter any subsequent database or Storage cleanup.
