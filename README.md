> Local prototype only. Authentication, OTP delivery, and persistence are simulated. Do not expose this version to the internet or use real data.

# BHOOMI (भूमि) — Pan-India Real Estate Marketplace

A complete, modern, production-oriented real estate marketplace for India. Discovers, buys, sells, rents, and lists residential apartments, luxury villas, commercial IT offices, retail showrooms, and RERA-approved plots across Indian metropolises and growth corridors with synchronized listing and interactive map discovery.

Built with **Next.js 14**, **React 18**, **TypeScript**, **Tailwind CSS**, **PostgreSQL with PostGIS**, **Supabase Auth & RLS**, **Real Google Maps Platform**, and strict security architectures.

---

## 1. Key Features

- **Real Google Maps Integration**:
  - Powered by the official Google Maps JavaScript API via `@googlemaps/js-api-loader`.
  - Interactive Google Maps in the **Search Results** (`/properties`) with custom SVG price badge markers (`₹1.25 Cr`, `₹45 L`), clustering, InfoWindows, and viewport bounds synchronization (`getBounds()`).
  - Interactive Google Maps in the **Listing Wizard** (`/list-property`) allowing listers to click or drag the marker to pinpoint exact latitude and longitude.
- **Fresh Marketplace (Zero Demo Listings)**:
  - All pre-existing sample real estate listings have been cleared. Listers can now post their own properties directly through the 8-step wizard!
- **Pan-India Discovery Experience**:
  - Filter across Indian states, top metropolitan cities (Mumbai, Bengaluru, Delhi NCR, Hyderabad, Pune, Chennai, Kolkata, Ahmedabad), micro-localities, and 6-digit Indian PIN codes.
  - Indian Rupee monetary formatting (`₹8.75 Cr`, `₹45 L`, `₹35,000 / mo`) with Indian comma groupings.
  - Indian land measurement units: Square Feet (`sq.ft`), Square Yards / Gaj (`sq.yd`), Guntha (`guntha`), and Acres (`acres`).
- **Synchronized List & Interactive Map Discovery**:
  - Seamless toggle between **List View**, **Split View (List + Map)**, and **Full Map View**.
  - Custom HTML price chip markers (`₹8.75 Cr`, `₹42 K/mo`) on the map with clustering.
  - Two-way interaction: hovering or clicking a listing card highlights its associated pin on the map; selecting a map pin highlights the card and triggers a property preview.
  - Viewport bounds synchronization with debounced spatial queries.
- **Privacy-Preserving Locations**:
  - Homeowner privacy toggle: for residential properties, displays an approximate vicinity circle on public maps rather than exposing exact doorstep coordinates.
- **Mandatory Lister Phone Verification (Anti-Fraud)**:
  - Required phone verification before a user can publish property ads to eliminate broker spam and phantom inventory.
  - E.164 normalization (`+91XXXXXXXXXX`) with 10-digit mobile number validation (starting with 6, 7, 8, 9).
  - Rate limiting (max 3 OTP requests / 10 minutes), 60-second resend cooldown timer, 5-minute expiration, and SHA-256 cryptographic OTP hashing.
  - Pluggable SMS Gateway architecture (`MockSmsProvider` for dev/test with explicit status indicators, `MSG91` / `Twilio` for production).
- **Multi-Step Listing Wizard (`/list-property`)**:
  - 8-guided steps: Intent & Category &rarr; Location &rarr; Map Coordinates &rarr; Specs & Measurements &rarr; Pricing & Terms &rarr; Amenities Checklist &rarr; High-Res Photos &rarr; Moderation Review.
  - Draft auto-saving and instant submission status.
- **Lister Dashboard (`/dashboard`)**:
  - Tabbed overview: Published, In Review, Drafts, Paused, Sold / Rented, and Rejected.
  - Direct buyer & tenant inquiry inbox with WhatsApp reply and visit scheduling.
  - Property version history viewer tracking all previous historical snapshots.
  - Verification center for phone and identity records.
- **Moderator & Administrator Panel (`/admin`)**:
  - Role-protected panel for Moderators and Administrators.
  - Listing Review Queue: inspect properties, approve (publishes & verifies listing), reject (with feedback), or request changes.
  - Spatial Duplicate Detector: scans PostGIS coordinates within 100 meters and 15% price band to detect multi-broker duplicate listings.
  - Citizen complaint & fraud report investigation desk.
  - User role management & account suspension enforcement.
  - Append-only immutable administrative audit logs.

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend Framework** | Next.js 14 (App Router, Server Actions & Route Handlers) |
| **Language** | TypeScript 5 (Strict Mode) |
| **Styling** | Tailwind CSS with custom Bhoomi design tokens (`#173F35`, `#F5F4EF`, `#263238`) |
| **Icons** | Lucide React |
| **Maps** | Official Google Maps Platform (`@googlemaps/js-api-loader`) |
| **Database** | PostgreSQL with PostGIS spatial extension |
| **Auth & Security** | Supabase Auth (Google OAuth, Email) + Row Level Security (RLS) |
| **Testing** | Vitest with 23 comprehensive unit, security, and spatial tests |

---

## 3. Directory Structure

```
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   │   ├── audit-logs/route.ts
│   │   │   │   ├── duplicates/route.ts
│   │   │   │   ├── moderation/route.ts
│   │   │   │   └── users/route.ts
│   │   │   ├── inquiries/route.ts
│   │   │   ├── otp/
│   │   │   │   ├── send/route.ts
│   │   │   │   └── verify/route.ts
│   │   │   ├── properties/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   └── reports/route.ts
│   │   ├── admin/page.tsx               # Admin & Moderation panel
│   │   ├── auth/
│   │   │   ├── login/page.tsx           # Google OAuth & Email sign in
│   │   │   └── verify-phone/page.tsx    # Indian Phone OTP verification
│   │   ├── dashboard/page.tsx           # Lister Dashboard & Inquiries
│   │   ├── list-property/page.tsx       # Multi-step listing wizard
│   │   ├── properties/
│   │   │   ├── page.tsx                 # Search results (List + Map View)
│   │   │   └── [id]/page.tsx            # Property detail view
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                     # Homepage
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.tsx               # Header with 1-click Demo Persona switcher
│   │   │   └── Footer.tsx
│   │   ├── property/
│   │   │   ├── FilterSidebar.tsx        # Search filters drawer
│   │   │   ├── PropertyCard.tsx         # Property card with map synchronization
│   │   │   ├── PropertyGallery.tsx      # Media gallery with fullscreen lightbox
│   │   │   ├── PropertyInquiryModal.tsx # Lead booking modal
│   │   │   ├── PropertyMap.tsx          # Interactive map with custom price pins
│   │   │   └── ReportModal.tsx          # Fraud & discrepancy reporting
│   │   └── wizard/
│   │       └── ListingWizard.tsx        # 8-step listing wizard
│   ├── lib/
│   │   ├── auth/
│   │   │   ├── context.tsx              # Auth context & demo persona switching
│   │   │   └── permissions.ts          # RBAC evaluator
│   │   ├── data/
│   │   │   ├── indianCities.ts          # States, metros, and localities
│   │   │   ├── mockData.ts              # Pan-India initial records
│   │   │   └── repository.ts            # Unified data layer (spatial, search, RLS)
│   │   ├── formatters.ts                # Rupee, Area, and Phone formatters
│   │   ├── sms/
│   │   │   ├── mockProvider.ts          # Development SMS adapter
│   │   │   ├── service.ts               # OTP hashing, rate limiting, and cooldowns
│   │   │   └── types.ts
│   │   └── supabase/
│   │       └── client.ts                # Supabase browser client
│   └── types/
│       └── index.ts                     # Strict TypeScript interfaces
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql       # Core tables, enums, triggers
│       ├── 002_postgis_and_spatial.sql  # PostGIS point, spatial GIST index, duplicate finder
│       ├── 003_rls_policies.sql         # Row Level Security policies
│       └── 004_seed_data.sql            # Pan-India seed data across Mumbai, Bangalore, etc.
├── tests/
│   ├── formatters.test.ts               # Currency, area, phone formatting tests
│   ├── otp_service.test.ts              # Cooldown, rate limit, and hash tests
│   ├── search_and_spatial.test.ts       # Spatial bounds & duplicate tests
│   └── security_and_auth.test.ts        # IDOR, privilege escalation, self-approval tests
├── .env.example                         # Documented placeholder environment configuration
├── package.json
├── tailwind.config.ts
└── vitest.config.ts
```

---

## 4. Local Development Setup

### Prerequisites
- **Node.js**: v18.17.0+ (Tested on v24.13.1)
- **npm**: v9.0.0+

### Steps
1. Navigate into the application directory:
   ```bash
   cd "Real Estate Listing Website"
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```
4. Run automated test suite:
   ```bash
   npm run test
   ```
5. Start local Next.js development server:
   ```bash
   npm run dev
   ```
6. Open your browser at:
   ```
   http://localhost:3000
   ```

---

## 5. Instant Demo Persona Switcher

For evaluation and testing, the top header bar includes 1-click persona switchers that allow you to test all access roles immediately without manual login:
1. **Verified Owner (`Rajesh K. Mehta`)**: Has a verified phone number (`+919820011223`). Can create, edit, pause, and mark their listings as sold. Can view received buyer leads in Dashboard.
2. **RERA Agent (`Ananya Deshmukh`)**: Licensed broker for Bangalore & Hyderabad with active RERA ID. Can manage multiple high-value commercial and villa listings.
3. **Unverified User (`Sunil Sharma`)**: New user account with unverified phone number. Illustrates mandatory OTP verification gating when attempting to publish listings.
4. **Moderator (`Priya Nambiar`)**: Listing Compliance Lead. Access to the Admin Review Queue (`/admin`) to inspect pending properties, approve, request changes, or reject listings.
5. **Administrator (`Vikramaditya Sharma`)**: Principal Administrator. Full permissions to manage user roles, suspend/restore accounts, and inspect audit logs.

---

## 6. Database Migrations & Supabase Configuration

When deploying with a live Supabase instance:
1. Create a new PostgreSQL database on [Supabase](https://supabase.com/).
2. Enable PostGIS extension under Database &rarr; Extensions:
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
3. Apply migrations in order via the Supabase SQL Editor:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_postgis_and_spatial.sql`
   - `supabase/migrations/003_rls_policies.sql`
   - `supabase/migrations/004_seed_data.sql`
4. Set your production environment keys in `.env.local`:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
   NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
   SUPABASE_SERVICE_ROLE_KEY="your-server-service-role-key"
   ```

---

## 7. Production Security Checklist

- [x] **Row Level Security (RLS)**: Enabled across all database tables (`profiles`, `properties`, `inquiries`, `verification_records`, `audit_logs`).
- [x] **IDOR & Privilege Escalation Prevention**: Verified via unit tests (`tests/security_and_auth.test.ts`) that ordinary users cannot edit another user's listings, approve their own listings, or alter their own roles.
- [x] **Secret Isolation**: Service role key, SMS credentials, and salt tokens are restricted to server-side environments and never exposed to client bundles.
- [x] **Phone Verification Enforcement**: Unverified accounts are strictly blocked from publishing listings until OTP verification succeeds.
- [x] **Anti-Abuse Controls**: 60-second cooldown timer, 3-attempt lockouts, and 5-minute session expirations on phone OTP requests.
- [x] **Immutable Audit Trail**: Changes to property status, moderation decisions, and user role modifications create append-only audit entries and historical version snapshots in `property_versions` and `audit_logs`.
- [x] **Geographic Privacy Protection**: Residential properties have option to hide exact doorstep addresses and display approximate radius circles on public map responses.

---

## 8. Backup & Disaster Recovery Guidance

1. **Daily Automated Backups**: Configure Supabase Automated Daily Backups with Point-in-Time Recovery (PITR) enabled for 7 to 30 days retention.
2. **Spatial Data Integrity**: Ensure geometry/geography columns are backed up using `pg_dump -Fc` with PostGIS extension preservation.
3. **Audit Log Retention**: Retain `audit_logs` and `property_versions` for at least 7 years in cold storage to meet Indian regulatory and dispute compliance.
4. **Media Recovery**: Store property photographs in Supabase Storage or AWS S3 with Cross-Region Replication (CRR) and versioning enabled.
