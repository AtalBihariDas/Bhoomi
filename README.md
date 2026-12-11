# Bhoomi

Bhoomi is a college real-estate listing project for finding and posting properties in India. This repository currently contains a local prototype with search, property details, a listing wizard, a lister dashboard, moderation tools, and a draft Supabase schema.

**Keep this version local.** The prototype uses simulated accounts and in-memory data. Production requests are disabled by default until real authentication, authorization, and persistence are integrated. Use synthetic data during testing.

## Run locally

Use Node.js 22.13+ in the 22 series or Node.js 24+ and npm.

```sh
git clone https://github.com/AtalBihariDas/Bhoomi.git
cd Bhoomi
npm ci
cp .env.example .env.local
npm run dev -- --hostname 127.0.0.1
```

Open http://localhost:3000. The original Google Maps integration is optional for Phase 1. If you already have a Google Maps JavaScript API key, restrict it to your development origin and API. Google Maps requires a billing-enabled project and imposes SKU-specific limits. Search list and manual coordinate input are available without a key. The free map migration remains pending.

## Verify a change

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm audit --omit=dev
```

To smoke-test the production build locally with synthetic data:

```sh
BHOOMI_ENABLE_LOCAL_DEMO=true npm start -- --hostname 127.0.0.1
```

Keep that setting unset in hosted environments. The Supabase variables show the public client configuration for the future integration. Phase 1 needs no database or Google OAuth configuration. Review the migration issues documented in PROJECT_PROGRESS.md before applying any SQL.

## Code layout

- `src/app` holds App Router entry points and API handlers.
- `src/features` holds customer, lister, administration, maps, and calculator logic.
- `src/components` holds shared layout, property presentation, and UI.
- `src/lib` holds authentication, repository and fixtures, configuration, SMS, and formatting.
- `src/types` holds the shared domain contracts.
- `supabase/migrations` holds the original SQL migration sequence.
- `tests` holds the existing Vitest suite.

See CONTRIBUTING.md for the branch and pull request workflow and PROJECT_PROGRESS.md for the audit.
