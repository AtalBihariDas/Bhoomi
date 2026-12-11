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
