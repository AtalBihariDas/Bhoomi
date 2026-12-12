# Bhoomi project progress

## Initial baseline

The original source was recovered from the laptop after the uploaded archive hit the 32 MiB transfer limit. A source-only copy excluded the private environment, dependencies, build output, and Git metadata. The extracted project itself had no Git history. The designated repository was empty before the clean baseline was published to main as `a33d51d158667c83a6dbd7921415d029d46a0a45`.

The shared baseline uses synthetic contact values in the fixture and seed, an empty environment template, and a prototype warning. A targeted pattern scan of the staged source found no recognizable private keys, GitHub tokens, Google API keys, Supabase secret keys, or JWTs. The laptop’s private environment file was excluded from copying and publication. No original commit history exists in the supplied folder to review.

## Phase 1 source audit

| Area | Findings |
| --- | --- |
| Routes and layout | One Next.js App Router root layout wraps the header, footer, and client authentication provider. Routes cover home, search, detail, listing submission, login, phone verification, lister dashboard, and admin. There is no separate customer dashboard or same-account interface switcher. |
| UI and types | Search filters, cards, galleries, inquiry and report forms, and Google maps are implemented. The modal overlays and Google loader initialization repeated code. Domain types were already centralized in `src/types/index.ts`. Tailwind 3 used separate content globs and a custom theme with dark sections. |
| Listing wizard | Eight steps gather property details, location, amenities, and photos. Draft and submit send requests to the in-memory API. The wizard starts with sample values and image URLs. Photo URLs are used in place of Storage uploads. Client-side validation needs corresponding server schemas. |
| Authentication and OTP | Client auth defaults to a verified fixture user. Email and Google sign-in are simulated, localStorage holds the demo persona, and the UI can select privileged demo personas. The OTP provider logs and returns demo codes. Its rate limits and sessions are process-local and the hashing salt has a known default. |
| APIs and authorization | Ten route handlers cover properties, inquiries, reports, OTP and administration. Several read endpoints return internal data without a verified session. Mutations use identity in request bodies or headers. Detail reads can also return listing version history, and display-level location masking does not redact exact coordinates from API responses. Treat these as deployment blockers. |
| Repository and dashboards | The synchronous repository stores data in process globals. Four collections reset when the module initializes. Separate instances and restarts lose changes. The lister dashboard uses a published-only search endpoint and can substitute unrelated listings when the owner has none. Admin queues and audit records use the mock repository. The customer has public discovery only. |
| Supabase and SQL | A public-client scaffold exists but the application routes do not use it. Four migrations define schema, PostGIS, RLS, and seed fixtures. Seed profile IDs must exist in `auth.users`, and some seed IDs contain non-hexadecimal UUID characters. Audit the public profile policy, profile privilege fields, staff helper search path, and audit-log insertion policy before live use. No SQL was applied. |
| Maps | Google Maps is the only implemented provider. Its JavaScript API requires a key and billing-enabled project with SKU-dependent quotas. Leaflet and Mapbox had no import, configuration, or runtime usage. Migration to free maps remains pending. |
| Dependencies | The original lockfile resolved Next.js 14.2.35. Next.js 16 is the active supported line. ESLint 10 was tested and its peer requirements conflict with plugins used by the Next preset. ESLint 9 remains for compatibility. Next.js and React are MIT, ESLint is MIT, and Vitest is MIT. |
| Configuration | The original template advertised service-role, SMS, and Storage settings that were unused. The prototype reads a Google browser key, public Supabase scaffold settings, and an optional server OTP salt. The Phase 1 production gate adds one server-only opt-in for loopback smoke testing. |

Reference documentation

- [Next.js support policy](https://nextjs.org/support-policy)
- [Next.js 16 upgrade guidance](https://nextjs.org/docs/app/guides/upgrading/version-16)
- [Google Maps JavaScript API usage and billing](https://developers.google.com/maps/documentation/javascript/usage-and-billing)

## Phase 1 changes

- Reorganized customer, lister, admin, map, and calculator code behind the same App Router paths. Kept the existing shared domain contracts, property presentation, and repository boundaries.
- Centralized map configuration and one-time initialization. Shared the native dialog shell between inquiry and report forms. Removed the repeated homepage promotional banner and simplified the search hero.
- Upgraded Next.js to 16.5.1, moved React to 19 and Vitest to 4, and added the matching Next.js ESLint preset and TypeScript route type generation. Updated the property route handlers for asynchronous route params.
- Removed unused Leaflet, Mapbox, their type packages, Supabase SSR, clsx, tailwind-merge, and direct Zod. Scoped the Zod patch to the dependency tree via an npm override for the lint toolchain.
- Added a production request gate around the prototype. Real server identity, authorization, and persistence remain required before hosted use.
- Preserved the four SQL migrations and recorded their live-deployment blockers. The baseline redacted contact fixtures in the seed. Phase 1 made no database changes.

## Verification and setup

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm audit` from the project root. Run `npm run dev -- --hostname 127.0.0.1` for local development. The README documents optional environment settings and a local production-build smoke test.

Some existing type and React effect patterns remain ESLint warnings. Follow-up work covers real authentication, Supabase RLS and persistent listing data, the customer dashboard and mode switcher, free maps, public location redaction, comparison, calculators, favourites, messaging, notifications, and deployment.

### Verified results

- Node.js 24.22.3 and npm 11.19.1. Clean install, TypeScript check, and production build passed.
- ESLint reported 0 errors and 114 warnings. The warning backlog includes legacy explicit types, deprecated image patterns, unused variables, and React effect findings.
- Vitest passed all 23 tests across four files. npm reported zero known dependency vulnerabilities.
- The production smoke test returned 503 for the home page and public and admin APIs by default. With the explicit loopback-only demo opt-in, five UI routes and property search returned 200 and an unknown detail ID returned 404.
- The property types and SQL migrations match the cleaned baseline. No live Supabase, OAuth, SMS, or Google Maps service was used during verification.

## Phase 2 — Light design system and responsive UI

Phase 2 branched from the merged Phase 1 main at `60d85e0`. It retains the existing routes, demo authentication and persistence, server request gate, migrations, and domain contracts.

- Replaced the shared header and footer with a light shell, horizontal desktop navigation, safe-area-aware mobile navigation, and keyboard-dismissable city and account menus. The existing demo personas and account actions remain available from the account menu.
- Added the requested color and spacing tokens, local Inter, restrained surfaces, focus states and reduced-motion support in `src/app/globals.css` and Tailwind.
- Created shared controls, cards, segmented controls, toast, status, skeleton, empty state, and pagination in `src/components/ui/primitives.tsx`. Extended the native dialog into desktop dialogs, mobile bottom sheets, and a filter drawer. Inquiry, reporting, and gallery overlays use the same dialog.
- Redesigned the discovery home, search, listing cards and details, photos, login and verification screens, listing wizard, lister dashboard, and administration. Search uses the existing API's page/limit support and shares filters in the URL. The admin user table uses a labelled scroll region on narrow screens.
- Kept app dependencies and SQL migrations unchanged. Inter is served with its SIL Open Font License. The homepage reuses the exterior photo already referenced by the listing wizard, served locally under the Unsplash License. No asset subscription or new service is needed.

Asset sources

- [Inter source and license](https://github.com/rsms/inter)
- [Existing exterior photo](https://images.unsplash.com/photo-1600585154340-be6161a56a0c)
- [Unsplash License](https://unsplash.com/license)

### Verify and run

Use the Node versions specified in README.md. No new environment configuration is required. Run:

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm audit
npm run dev -- --hostname 127.0.0.1
```

The existing prototype still uses demo identities and in-memory data. Google Maps key handling is retained; the no-key fallback can be checked locally. A paid map integration or live data deployment is outside Phase 2.

### Phase 2 verification results

- TypeScript, ESLint, all 30 Vitest tests, and the production build passed. This includes seven new search URL regression cases. ESLint reported 0 errors and 97 warnings. npm audit reported 0 known vulnerabilities.
- Chromium checked all existing UI routes on the production build at 320×720, 390×844, 768×1024, 844×390, 1440×900, and 3840×2160. It exercised all eight wizard steps, pagination, keyboard dismissal and focus restoration, the map fallback, adaptive listing grids, and the populated admin table. Test fixtures populated otherwise empty property views. No document-level horizontal overflow was observed.
- A narrow-screen axe smoke scan of seven top-level routes reported zero violations from the enabled WCAG 2.0 A/AA and 2.1 AA rules. Live Google Maps and external authentication were outside this verification.
- The default hosted prototype gate returned 503 for home, property search and the admin users API. No credentials, dependencies or database changes were introduced.

## Phase 3 — Supabase persistence and Google authentication

Branched from the merged Phase 2 main at `27c8898`. Kept the Phase 2 design and Next.js API routes. Removed simulated accounts, insecure caller-supplied identities, fake phone OTP, and the process-global repositories.

- Server-only Supabase SSR client, Google PKCE callback, HTTP-only cookies, server-verified profiles, logout, protected pages, optional allowlist with a Before User Created hook, and private optional contact settings.
- Reused and secured the existing property, attributes, locations and profile tables. Renamed existing media and audit tables to `property_images` and `admin_audit_logs`. Added expiry, rental frequency, area conventions, and normalized square metres. Created saved searches, conversations, messages, visit requests, notifications, property views, listing status history, and the registration allowlist. Favorites and reports reuse existing tables.
- Public database RPCs project published, unexpired listing data with rounded coordinates. Protected writes derive identity from the verified session and database `auth.uid()`. Administration, listing history, saved data, conversations and Storage use restricted grants and Row Level Security. Administration and ownership checks run in the database as well as in Next.js where applicable.
- Added persistent listing creation, editing, moderation, normalized conversation messaging and visit requests, favorites, reports, notifications, private photo uploads, saved-search APIs, and PostGIS duplicate queries. Sensitive writes use database-backed per-account rate limits. The upload API re-encodes photos as WebP without EXIF metadata.
- Added Supabase SSR and Zod (MIT), and declared Sharp (Apache-2.0), already used by Next.js, for image sanitation. Supabase Free listed 500 MB database, 1 GB file storage, and 50,000 monthly active users when checked. Google sign-in requires OAuth setup. The existing optional Maps integration can be left disabled.
- Preserved the prototype seed as a historical reference outside the migration directory. Added a development-only, non-public draft seed and database integration tests. No remote migration was applied.

### Verification

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm audit`. See README.md for Supabase setup, OAuth, admin promotion, and optional configuration.

The replaced simulation tests were removed. Validation tests and SQL integration coverage check the replacement behavior. Local SQL verification used PostgreSQL via PGlite with PostGIS and local Auth/Storage schema stand-ins. No hosted Supabase credentials were provided. Genuine registration, Google login, logout, browser session restoration, and full Storage transfer on the hosted stack require the documented configuration and manual checks.

- A clean dependency install, TypeScript, 25 Vitest tests, production build, and npm audit passed. ESLint completed with 0 errors and 75 warnings. npm audit found 0 known vulnerabilities.
- PostgreSQL/PostGIS tests applied all nine migrations and verified profile creation, publication and privacy, role isolation, listing edits and history, participant-only messages and visits, favorites, reports, upload reservations, image isolation, PostGIS duplicate lookup, and allowlist behavior. A committed draft survived reopening the database on disk.
- The production build served the public shell without credentials, redirected all protected pages, returned a configuration error for unavailable data, rejected cross-origin OAuth initiation, and confirmed the OTP route was removed.

### Hosted acceptance preparation

The private Cloud preview was switched from Phase 2 to the Phase 3 production build. The public shell and configuration error were verified. The user confirmed there is no Supabase project yet, so hosted migrations, Google authentication, and live application acceptance remain pending. The README documents separate local and hosted callback configuration and the two-account acceptance flow.

Phase 2 had 30 Vitest cases. Phase 3 removed 15 tests tied to the simulated repository and OTP service and added 10 validation and OAuth return-path cases, leaving 25 Vitest tests. The separate SQL suite now explicitly covers the old city, transaction type, price and spatial filters, moderator approval, owner isolation, immutable version snapshots, and role/suspension boundaries. The fake-OTP delivery and cooldown cases were retired with the feature. The expanded integration suite and 25 Vitest tests passed locally. Phase 4 has not started.

### Hosted Supabase migration & connectivity checkpoint

- Created local `.env.local` (ignored by Git) targeting `https://izxsxuravprkzofvsobd.supabase.co` and `BHOOMI_APP_URL=http://localhost:3000`.
- Linked Supabase CLI (`3.6.0`) to `izxsxuravprkzofvsobd` (`ap-northeast-2`, Postgres 17).
- Added `SET LOCAL search_path TO public, extensions;` to `001_initial_schema.sql` and `002_postgis_and_spatial.sql` so `uuid-ossp` and `postgis` resolve on hosted Supabase where extensions live in the `extensions` schema.
- Applied all nine migrations (`001`–`009`, with `004` as a no-op and `supabase/legacy/` excluded) via `supabase db push --remote --yes`; `supabase migration list --remote` confirmed `001`–`009` applied remotely.
- Verified hosted schema (`spatial_ref_sys` active, all application tables at `0` rows / no demo seed data), anonymous RLS isolation (`401` on protected tables and `bhoomi_profile`), `bhoomi_search` RPC (`200`, `{"data":[],"total":0}`), and local `next dev --webpack` connectivity at `http://localhost:3000` (`/` and `/api/properties` returning `200`).
- Pending: Google OAuth setup in Google Cloud Console & Supabase provider/URL settings, followed by two-account hosted acceptance testing.

### Hosted acceptance testing & final Phase 3 verification

- Configured Google Cloud OAuth (External, Testing, two Google test users, Web application client) and enabled the Google provider in Supabase (`izxsxuravprkzofvsobd`) with Site URL `http://localhost:3000` and Redirect URL `http://localhost:3000/auth/callback`.
- Verified live two-account acceptance testing on `http://localhost:3000`:
  - **Authentication & session persistence:** Live Google OAuth sign-in, profile creation, session restoration on reload, sign-out, and `/auth/login?next=...` redirects on `/dashboard`, `/list-property`, `/inbox`, `/account`, and `/admin`.
  - **Mode switching, listing creation & private Storage:** Customer/Lister header switching, 8-step wizard submission, WebP upload via `POST /api/property-images` (`201`), pre-moderation privacy (`404` on unauthenticated detail/image and `total: 0` in search), and listing editing + persistence.
  - **Admin moderation & redaction:** Promoted Member A to `admin`, approved the test listing in `/admin`, confirmed `admin_audit_logs` entry, and verified public API responses round coordinates (`12.98, 77.64`) and redact `address_line`, `lister_id`, `moderation_notes`, and `storage_path`.
  - **Two-account isolation & interactions:** Verified Member B (`registered`) cannot access `/admin` (`403` on admin APIs, redirected in UI) or edit Member A's listing (`404`); tested favorites, saved searches (`201`), inquiry + visit request, two-way `/inbox` messaging (`201`), `PATCH /api/notifications` read-state (`200`), and persistence across a full Next.js server restart.
- **Bug fixed during acceptance testing:** Updated `src/app/api/properties/[id]/route.ts` to allow optional `change_reason` on status `PATCH` requests from `ListerDashboard.tsx`, then verified **Pause Ad** (`200`) removed the test listing from public search (`total: 0`).
- **Vitest count note (30 → 25):** Phase 3 retired `tests/otp_service.test.ts`, `tests/search_and_spatial.test.ts`, and `tests/security_and_auth.test.ts` (tied to removed fake OTP and in-memory repositories) and replaced them with `tests/backend_validation.test.ts` (10 tests) plus `supabase/tests/backend.sql` (PostgreSQL/PostGIS/RLS suite).

### Phase 3 closure summary

- **Status:** Phase 3 completed; all nine hosted migrations (`001`–`009`) applied on Supabase project `izxsxuravprkzofvsobd` (Free plan retained; Google Maps billing disabled).
- **Live verification:** Google OAuth, two-account acceptance testing (Member A `admin` and Member B `registered`), PostgreSQL/PostGIS persistence, RLS isolation, and private `property-images` Storage security verified.
- **Automated & build checks:** `25` Vitest tests passed, `0` ESLint errors (`75` legacy warnings remaining), TypeScript `typecheck` passed, `0` `npm audit` vulnerabilities, and Webpack production build (`npx.cmd next build --webpack`) passed (`28/28` routes).
- **Build reliability note (Windows):** Default `next build` (Turbopack) failed in this Windows environment due to OS/sandbox restrictions (`os error 5` junction creation in sandbox; `connect EACCES 127.0.0.1` on child worker IPC outside sandbox). Using `npx.cmd next dev --webpack` and `npx.cmd next build --webpack` builds cleanly without modifying dependencies or architecture.

## Phase 4 — Switchable Customer & Property Lister interfaces

Branched from synced `main` (`8f95861`) onto `phase-4/customer-lister-interfaces`. Preserved the Phase 3 Supabase backend, Google OAuth, RLS policies, and Phase 2 light design system.

- **Separate route groups & shared session:** Created `src/app/(customer)/` (`CustomerShell`) and `src/app/(lister)/` (`ListerShell`) sharing `AuthProvider`, `ModeProvider` (`localStorage` + `bhoomi_mode` cookie), unread notification badge, and user profile. Kept `/admin` in a separate protected route.
- **Interface switcher:** Added an always-accessible `Find a Property` / `List a Property` switcher in `Header.tsx` that preserves session, saved properties, and unsaved `ListingWizard` drafts (`bhoomi:listing-draft:v1`).
- **Customer Mode:** Updated `HomePage.tsx` with `Buy`, `Rent`, `Land`, and `Student Accommodation` intents, recent & recommended properties, and Property Tools links; added `/saved` (`SavedPropertiesPage`), `/tools` (`EMI Calculator`, `Home Affordability`, `Indian Land Area Converter`), and `/inquiries` with guest-friendly sign-in prompts.
- **Property Lister Mode:** Added `ListerOverview` (`/dashboard`) with 7 real database-backed metrics (`Total Properties`, `Active Listings`, `Draft Listings`, `Pending Approvals`, `Property Views`, `New Inquiries`, `Upcoming Visits`), upcoming visit accept/decline controls, collapsible desktop sidebar, compact 5-item mobile bottom nav, `/my-properties`, `/list-property`, `/inbox`, and `/lister/profile`.
- **Verification:** `npm run lint` (`0` errors, `76` warnings), `npm run typecheck`, `npm test` (`4` files, `29/29` tests including `tests/calculators.test.ts`), and `npx.cmd next build --webpack` (`33` routes) all passed. End-to-end Chrome verification passed across guest/authenticated flows, mode switching, draft preservation, and `390×844` mobile viewports with `0` console errors and `0` horizontal overflow.

### Phase 4 final verification & hardening

- **Draft isolation & sign-out cleanup:** Scoped `ListingWizard` drafts by user ID (`bhoomi:listing-draft:v1:<userId>`) and cleared all `bhoomi:listing-draft:*` keys on sign-out in `Header.tsx`.
- **Calculator & regional disclosures:** Guarded `calculateEmi` and `calculateAffordability` against `NaN`, `Infinity`, and negative boundary values (`30/30` Vitest tests passing); added explicit Maharashtra/Karnataka Guntha and Punjab/Haryana Marla regional notes in `PropertyTools.tsx`.
- **Code quality:** Resolved all Phase 4 `react-hooks/set-state-in-effect` and unused-parameter ESLint warnings (`0` errors, `72` warnings — below Phase 3's `75`); `next typegen && tsc --noEmit` and `npx.cmd next build --webpack` (`33` routes) passed. Phase 4 marked completed.

## Phase 5 — Property submission and management

Branched from `main` (`2f1aa35`) onto `phase-5/property-submission-management`.

- **Database & APIs (`010_phase5_listing_management.sql`):** Applied migration `010` to hosted Supabase (`001`–`010` remote). Added `bhoomi_property_image_delete` Storage policy + `DELETE /api/property-images` for abandoned upload cleanup, `bhoomi_lister_duplicate_check` RPC + `POST /api/properties/duplicates`, `archived` lister status transition in `bhoomi_change_status`, and `hide_exact_address` visibility support in `bhoomi_write_listing` / `bhoomi_listing`.
- **Simplified 3-step Listing Wizard (`ListingWizard.tsx`, `listingUtils.ts`):** Replaced the 8-step wizard with 3 steps (Property Details, Location & Pricing, Photos & Publish), 12 property types with context-sensitive fields (land hides bedrooms/bathrooms/furnishing; student stays show Wi-Fi/food/attached bath/roommates), live total monthly rent & price/sq.ft calculations, client-side WebP compression targeting ~200–300 KB (up to 6 images, drag-and-drop, cover selection, reorder, remove, retry), Listing Quality Checker percentage, and full preview.
- **Listing Management (`ListerDashboard.tsx`):** Added `Duplicate` as draft, `Submit for Approval`, `Pause` / `Republish`, `Mark as Sold` / `Mark as Rented`, and `Archive` with confirmation dialogs across all listing statuses (`Draft`, `Pending Approval`, `Published`, `Paused`, `Sold`, `Rented`, `Rejected`, `Expired`, `Archived`).
- **Verification:** `npm run lint` (`0` errors, `59` warnings), `npm run typecheck`, `npm test` (`5` files, `33/33` tests), and `npx.cmd next build --webpack` (`34` routes) all passed. Chrome verification passed across context-sensitive forms, rental/price calculations, quality checker, `Save Draft` (`201`), `Duplicate` (`201`), `Archive` with confirmation (`200`), and `Submit for Approval` (`200`) with `0` console errors; test listings cleaned up afterward (`0` remaining).

## Phase 6 — Customer property discovery

Branched from `main` (`0852102`) onto `phase-6/customer-property-discovery`.

- **Backend Search & Spatial Distance (`011_phase6_discovery_search.sql`, `validation.ts`, `searchFilters.ts`):** Extended `bhoomi_search` RPC and Zod/URL schemas with `minArea`/`maxArea`, `bathrooms`, `amenities` (Amenities & Student Facilities), `negotiable`, `student`, `maxDeposit`, PostGIS straight-line college distance (`collegeLat`/`collegeLng`/`maxDistanceKm`), `area_desc`/`relevance` sorting, and `limit = 12` default.
- **Property Cards, Comparison & Personalization:** Made `PropertyCard` fully clickable with availability status,Favourite toggle, and `Compare` toggle (`CompareProvider` + `CompareBar` side-by-side modal for up to 4 properties). Added `recordRecentlyViewed` and rule-based `buildRecommendationParams` in `src/lib/personalization/storage.ts`.
- **Discovery & Detail Pages (`PropertiesPage.tsx`, `FilterSidebar.tsx`, `PropertyDetailPage.tsx`):** Added primary filter bar, `More Filters` drawer (including labeled straight-line college proximity), active filter chips, `Clear All`, `Save search`, controlled `Load more properties`, and Property Detail actions (`Save`, `Compare`, `Share`, `Report`, total monthly rental cost, and integrated EMI / Land Conversion previews).
- **Verification:** `npm run lint` (`0` errors, `46` warnings), `npm run typecheck`, `npm test` (`5` files, `34/34` tests), and `npx.cmd next build --webpack` (`34` routes) all passed. Live `GET /api/properties` queries and Chrome UI checks on `/` and `/properties` (URL filter sync, More Filters drawer, active chips, `Clear All`, and `390×844` mobile layout) passed with `0` console errors.

## Phase 7 — Free Leaflet and OpenStreetMap

Recovered Hydrogen's pushed `85be252` on `phase-7/free-leaflet-maps` in a separate worktree. It was one commit ahead of `main` at `1929191`. PR #8 was already merged and was the Phase 6 PR. The Phase 7 branch already contained Leaflet discovery and detail maps, clustering, map/list/split controls, a mobile preview, a listing pin picker, and removal of Google Maps code and packages.

- Fixed blank tile configuration defaults, initialization when listing data arrives before Leaflet, co-located price markers, viewport persistence, and mobile map controls. Shortened the existing mode switcher labels on narrow screens to prevent page overflow while preserving the accessible name.
- Moved Near Me radius filtering ahead of pagination. Migration `012_phase7_maps.sql` uses rounded public coordinates for both nearby and existing college distance queries. The browser sends approximate user coordinates for nearby search. Search This Area refreshes the cards and pins without remounting the map.
- Moved optional address lookup behind a signed-in API. It uses an identifying User-Agent, explicit searches, a bounded cache, a shared database request lease, and an optional alternate provider. Enable it with `NOMINATIM_CONTACT_EMAIL`. Pin placement remains available without lookup.
- No packages were added after recovering the branch. Leaflet is BSD-2-Clause. OpenStreetMap tile and Nominatim usage policies are linked from the README. No paid services were enabled and migration 012 was not applied remotely.

### Verification

- Clean npm install, TypeScript, 40 Vitest tests across six files, webpack production build, and npm audit passed. ESLint reported 0 errors and 36 warnings. The warnings concern existing React effects, unused symbols, image hints, and TypeScript annotations.
- Browser tests against the production server at 390, 768, and 1440 px verified all discovery views, price clusters and selection, preview sheets, synchronized filters, viewport stability, geolocation success and denial, radius controls, location privacy circles, directions, and no document overflow. A separate 320 px check verified the mode switcher and header.
- Synthetic signed-in browser tests checked the draggable picker, explicit lookup and cache behavior, draft recovery, listing submission, image upload, editing, saved properties, comparison, and session reload. PostgreSQL/PostGIS tests applied all twelve migrations locally and verified persisted data, rounded-distance privacy, authorization, and application-wide lookup rate limiting.
- A live OpenStreetMap tile returned HTTP 200. Chromium timed out loading live tiles, so interactive layout checks used intercepted tile responses. The hosted Supabase public search and Google-enabled provider setting responded successfully. Fresh live Google sign-in, configured public Nominatim lookup, hosted writes and Storage are still pending Phase 7 acceptance.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm audit`, and `npm run build -- --webpack`; use `npm start` after building. The PR is ready for review. Hosted application of migration 012 and the live acceptance checks are pending before merge.

## Phase 8 — Property comparison and financial tools

Phase 8 started from approved `main` at `f512245`, which includes the merged Phase 7 map work. Development branch `phase-8/comparison-property-tools` and [PR #10](https://github.com/AtalBihariDas/Bhoomi/pull/10) target `main`.

- Comparison uses the existing property controls and Leaflet map. The browser stores at most three IDs, including the migration of older browser selections. Shared URLs fetch published listings from the public search API, independently of local selections. Price highlighting requires matching transaction type, currency and billing period. Area comparison and per-square-foot rates use normalized measurements.
- EMI uses reducing-balance amortization, including zero interest, with synchronized inputs, annual and monthly schedules and browser printing. Property details and comparison links pass the sale price into the calculator. Purchase and rental affordability subtract household costs and reserve emergency savings. Explore receives only derived filters. Rentals are filtered by monthly-equivalent base rent and deposit. Calculator inputs are kept in the active browser session.
- The converter has 17 units and documented regional conventions. The lister wizard and details reuse the same unit data. The original area, unit and convention are stored alongside generated square metres. Custom factors are available in the standalone tool. The deed’s convention takes precedence when surveying practices differ.
- The implementation is in `src/lib/compare`, `src/features/calculators`, `src/features/customer`, `src/features/lister`, the shared property cards and map, and the routes at `/tools`, `/compare` and `/land-area-sources`. No dependency, private environment variable or paid service was added.

### Database and configuration

Migration `013_phase8_property_tools.sql` recreates the derived column inside a transaction, changes original area storage to full-precision numeric, retains the original listing fields, and adds regional validation and public comparison and rental search filters. Deployment should follow a staging test and Supabase dry run. Hosted Supabase and production hosting were left unchanged. Public search and listing entry require migration 013 when the Phase 8 app is deployed.

### Verification

- `npm ci`, `npm run typecheck` and `npm run build -- --webpack` succeeded.
- Vitest passed all 51 tests across seven files. The 11 new tests exercise comparison limits and money bases, reducing-balance math and schedules, rent and purchase affordability, and regional area and API validation.
- ESLint reported zero errors and 36 pre-existing warnings. `npm audit --audit-level=high` reported zero vulnerabilities.
- Local PostgreSQL via PGlite and PostGIS applied migrations 001–013. The backend suite verified public listing access, original area precision, regional normalization, monthly rent and deposit filtering, private location redaction and listing persistence through a database restart.
- Chromium smoke tests passed at 320×700, 768×1024, 844×390, 1440×900 and 3840×2160. They covered overflow, maps, differences, comparison replacement and refresh, shared links, EMI prefills, affordability filters, regional inputs and copying, and draft restoration in the lister wizard. Chromium produced a nine-page monthly amortization PDF. Browser checks used local listing and tile fixtures.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build -- --webpack
npm run dev
```

Run the backend regression suite against a development database with migrations applied using `psql "$BHOOMI_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/backend.sql`. The suite runs in a transaction and rolls back its fixtures. Use the README’s Supabase project linking, dry run and migration history commands before hosted deployment.

### Hosted finalization checkpoint

- Synchronized with approved merge commit `056ab450baa4969ab2d5aa6e3691e7e5699e1c92` on `main`. Supabase migration history contained 001–011. Versions 012 and 013 were pending at preflight. Aggregate checks found no existing property or property attribute rows.
- The project was on the Free plan, and its dashboard reported that scheduled backups were unavailable. The owner explicitly waived the backup and restoration checks for this development rollout.
- Started the merged production build on the private Cloud portal using the existing Supabase project. Public search returned HTTP 200 with zero listings. The dashboard allowed the localhost OAuth callback at preflight. Add the exact private preview origin plus `/auth/callback` to Supabase Redirect URLs for owner acceptance.
- ESLint reported zero errors and 36 warnings. TypeScript and the production build passed. Vitest passed 51 tests, and the dependency audit reported zero vulnerabilities. Local Postgres/PostGIS applied all 13 migrations and passed backend regression and restart persistence. A local incremental upgrade from 011 preserved source measurements and derived square metres for six representative pre-existing listings.
- Chromium passed the public preview workflows at mobile, tablet, laptop, desktop and 4K widths. Checks covered calculators, annual and monthly amortization, budget links, all 17 area units, regional differences, a nine-page EMI PDF, and the public empty states. Published-listing comparison, mapped markers, authenticated listing workflows, moderation, inquiries, messaging and notifications still require hosted acceptance after the database and OAuth prerequisites.
- No paid service was activated and no hosted schema or user data was changed during this checkpoint.

### Hosted finalization result

The Supabase SQL Editor confirmed migrations 001–011 and zero property and property-attribute rows before the change. Both canonical migrations passed together in a rollback-only transaction. Migration 012 committed first and migration 013 committed after its guard confirmed 012. Each transaction wrote its own matching version and name into `supabase_migrations.schema_migrations`. The final history contains all 13 versions.

The hosted backend regression passed and rolled back all fixtures. It exercised regional area validation and precision, published listing ID search, rent and deposit filtering, public location redaction, listing edits and moderation, inquiries, messages, favorites, allowlisting, Storage ownership and geocoder lease behavior. Counts remained at two Auth accounts, two profiles, zero properties and zero Storage objects. The rollout used the existing Free project and preserved its accounts, data and access rules.

The [archived SQL Editor scripts](supabase/operations/phase8-hosted/README.md) contain the exact dry-run and apply transactions. The preview continues to use the merged application build. Live owner Google sign-in and populated browser acceptance remain pending the private callback allowlist entry and an authorized Google sign-in.

### Astra preview access

The Cloud environment still advertises its owner-only HTTP portal on port 3000. The Bhoomi server is healthy. Its home page, sign-in page and hosted property API returned HTTP 200 from within the Cloud environment. The portal rejected unauthenticated access with HTTP 401, and the owner reported an access denial in Astra. This session offers no alternate private preview URL or forwarding action.

Browser OAuth and populated acceptance remain pending. Use the same Codex account and workspace that own the original preview, or run a local checkout with `BHOOMI_APP_URL=http://localhost:3000` and the existing Supabase publishable configuration. The registered local callback is `http://localhost:3000/auth/callback`. Supabase and Google OAuth settings were preserved.

## Phase 9 — Reactive member and staff workflows

PR #11 was merged at `8c4867b32defa8a3b567f60cebec3d6b3ff81ab7`. The Supabase dashboard confirmed all 13 hosted migration records after the merge. The browser OAuth and populated hosted acceptance tasks remain open.

- Favourites use shared optimistic state with per-listing write protection and rollback. The Saved page removes listings as the shared state changes. Favourites reconcile against the account when the window regains focus and every 60 seconds while visible.
- The inbox refreshes threads every 30 seconds and the active transcript every 12 seconds while visible. In-flight reads are cancelled when the view is hidden or unmounted. Successful sends render immediately, and earlier requests cannot overwrite them.
- The header and inbox share a server-counted unread total and notification state. Reading a notice updates both views, and conversation notices link to the corresponding thread.
- The administration dashboard refreshes every 45 seconds while visible and after staff actions. It keeps the last available result during transient failures, prevents concurrent mutations, shows action errors inline, and supports keyboard selection of queue items.
- Changes use the existing Supabase permissions and APIs. No migration, new dependency, credential or hosted configuration change is required.

The webpack production build, TypeScript, 51 Vitest tests, ESLint and the dependency audit passed. Chromium exercised failed favourite rollback, the Saved page, local-fixture messaging and incoming refresh, notification read state, moderation, and account suspension at mobile width. The protected workflows used synthetic accounts in an isolated test fixture. Hosted browser acceptance remains pending.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build -- --webpack
npm audit --audit-level=high
```

## Phase 10 — Release readiness

PR #12 was merged at `2db9a5a1817adfe5e56c1452a37fc95c4fed29ff`. The review follow-up in PR #13 reached `main` before Phase 10 began. The Phase 9 fixes preserve the latest-message position, refresh favourites after an overlapping first load, and clear staff data after access is denied. TypeScript, 51 tests, webpack, lint and audit passed for Phase 9. Chromium exercised the fixes with synthetic accounts.

Recovery checked accessible Bhoomi worktrees, local and remote branches, recent PRs, stashes, reflogs, worktree changes and unreachable local commits. No Phase 10 checkpoint was found. The earlier Astra session was not available in the selected Cloud workspace. Phase 10 reconstructs the requested release work on `phase-10/release-readiness` and [draft PR #14](https://github.com/AtalBihariDas/Bhoomi/pull/14).

- Saved properties use one application request with bounded database batches. Public visibility and expiry rules remain in the existing search RPC. Saved search failures show a retry independently of saved listings.
- Page-level error and 404 views offer a recovery route. Comparison and property tools use the existing main landmark, and the image optimizer permits the two external hosts used by the app. Media stored in Supabase still uses the app’s existing access-controlled image endpoint.
- Browser headers cover MIME sniffing, referrer policy, and camera, microphone and same-origin location permissions. Playwright Core and axe-core are test-only dependencies. The browser suite uses synthetic accounts.
- Free deployment and teammate collaboration steps are documented. No new migrations, credential changes, or hosting changes are required for this branch.

### Release verification

- TypeScript and the webpack production build passed. Vitest passed all 51 tests. ESLint reported zero errors and 29 existing warnings. The dependency audit reported zero vulnerabilities.
- `npm run test:e2e -- --production` passed at 320×700, 768×1024, 844×390, 1280×800, 1440×900 and 3840×2160. Chromium verified the public pages, comparison, keyboard skip link, 404 response, property-detail retry, protected route boundaries, security headers, and fixture-backed favourites, notifications, inbox and administration. Axe reported zero violations for the checked public pages at 320 px.
- A fresh local PostgreSQL/PostGIS fixture passed migrations 001–013 and the rollback-only backend regression suite. The hosted migration history and data were left undisturbed.
- The test-only packages use the Apache-2.0 license for Playwright Core and MPL-2.0 for axe-core. The hosted provider documentation was checked during deployment preparation. Phase 10 remains a draft pending hosted Google OAuth, populated browser acceptance and deployment approval.

### Release review

Reviewed the Phase 10 diff on top of `main`. The saved-property batch derives IDs from the signed-in member’s RLS-protected favourites and returns the existing public listing projection. Debug information and credential values are absent from the release diff. The response header, protected route, cross-origin write rejection, retry and missing-page checks passed in the local Chromium run.

Rechecked all 51 Vitest tests, TypeScript, the webpack production build, and the Chromium suite at six viewport sizes. ESLint reported zero errors and 29 existing warnings. The dependency audit reported zero vulnerabilities.

Vercel Hobby is the recommended independent deployment target for this non-commercial college project. The session had no Vercel login, project link, or GitHub Vercel installation for Bhoomi. The existing Supabase Auth settings still report Google enabled. [The release runbook](docs/release.md) records how to deploy the exact draft revision, register the stable app redirect, and run hosted acceptance. The Google OAuth client callback and existing database configuration remain unchanged. Draft PR #14 stays open pending the deployment URL and hosted tests.

### Vercel production baseline and remaining acceptance

The owner deployed Bhoomi to [the Vercel Hobby production site](https://bhoomi-pink.vercel.app/) and confirmed Google sign-in, profile access, the lister workspace and the Administration menu. The production app callback is `https://bhoomi-pink.vercel.app/auth/callback` and the owner preserved the existing localhost redirect. This records the owner’s production result. Sign-in on the Phase 10 preview remains pending.

Verified the public production home page, Explore, Tools and listing search API. The API returned zero published listings. Guest requests to the listing wizard and Administration redirected to sign-in. Chromium rendered OpenStreetMap tiles and exercised the zero-interest EMI result, affordability output, and square-foot conversion. Published-listing pins, favourites, populated comparison, authenticated listing and image upload, moderation, messaging, notifications and ordinary-user permissions still require test accounts and synthetic data.

Production served the Next.js default identifying header and did not return the Phase 10 permissions header on the checked route. This public check does not establish that the draft commit is deployed. The Phase 10 preview URL, deployed commit identity and four production build warning lines need Vercel deployment details. The [release runbook](docs/release.md) records the preview redirect, cleanup and log retrieval steps. PR #14 stays open as a draft.
