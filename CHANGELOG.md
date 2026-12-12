# Changelog

## Unreleased

- Prepared repository collaboration guidelines and a baseline progress record.

- Imported the original prototype with sanitized local configuration and sample contact data.
- Upgraded the framework and verification tooling, grouped feature modules, and consolidated shared map and dialog code.
- Disabled prototype requests in production by default.
- Redesigned the existing Bhoomi routes with a shared light design system, adaptive navigation, responsive property grids, and keyboard-friendly overlays.
- Replaced demo sessions and process-local listing data with Supabase Google OAuth, persistent listing operations, messaging, moderation, favorites, and private image storage.
- Applied hosted Supabase migrations (`001`–`009`, including `extensions` `search_path` fixes), verified live Google OAuth and two-account acceptance flows, and allowed optional `change_reason` on listing status updates.
- Closed Phase 3 with final acceptance documentation and Windows `--webpack` dev/build verification guidance.
- Implemented Phase 4 switchable Customer and Property Lister interfaces with separate route groups, header mode switcher, `/saved`, `/tools`, `/inquiries`, `/dashboard` live metrics, `/my-properties`, `/lister/profile`, and unsaved draft preservation.
- Implemented Phase 5 simplified 3-step property submission wizard, context-sensitive forms, client-side WebP compression, listing quality checker, duplicate warnings, and full listing lifecycle management (`010_phase5_listing_management.sql`).
- Implemented Phase 6 customer property discovery: extended `bhoomi_search` (`011_phase6_discovery_search.sql`), primary & More Filters drawer, active filter chips, controlled Load More (`12` per batch), clickable `PropertyCard` with `CompareBar`, rule-based recommendations, recently viewed tracking, and enhanced `PropertyDetailPage`.
- Replaced Google Maps with Leaflet and OpenStreetMap. Added private-area map rendering, an interactive listing pin, and viewport and nearby discovery. Hardened locality lookup with a shared rate limit and explicit search.
- Completed three-property comparison, home loan EMI schedules and PDF printing, purchase and rental affordability, and a 17-unit land area converter. Added normalized square-metre storage and search in migration 013.
- Verified the merged Phase 8 build against the hosted public database and documented the Free-plan backup and private-preview acceptance procedure.
- Applied hosted migrations 012 and 013 through the Supabase SQL Editor, confirmed all 13 history entries, and passed the rollback-only hosted regression suite.
- Added foreground updates for favourites, conversations, notifications and administration. Favourites roll back failed writes, and the inbox and header share the unread count.
- Batched saved property requests, added localized page recovery and 404 states, tightened image sources and browser response headers, and corrected duplicate page landmarks.
- Added a reproducible Chromium and axe release suite and documented free hosting and teammate setup.
- Added the independent Vercel Hobby acceptance runbook and rechecked the Phase 10 release candidate.
