-- ==============================================================================
-- BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
-- Migration 001: Core Schema & Enums
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
SET LOCAL search_path TO public, extensions;

-- 1. ENUM TYPES
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('visitor', 'registered', 'owner', 'agent', 'moderator', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE transaction_type AS ENUM ('buy', 'rent', 'lease', 'pg');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE property_category AS ENUM (
    'apartment',
    'villa',
    'builder_floor',
    'penthouse',
    'studio',
    'plot_land',
    'commercial_office',
    'commercial_shop',
    'commercial_showroom',
    'commercial_warehouse',
    'commercial_land',
    'industrial_shed',
    'project'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE listing_status AS ENUM (
    'draft',
    'pending_review',
    'changes_requested',
    'published',
    'rejected',
    'paused',
    'sold',
    'rented',
    'archived'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE furnishing_status AS ENUM ('unfurnished', 'semi_furnished', 'fully_furnished');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE seller_type AS ENUM ('owner', 'agent', 'builder');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE inquiry_status AS ENUM ('new', 'viewed', 'contacted', 'scheduled', 'closed', 'spam');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. USER PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT,
  phone_verified BOOLEAN DEFAULT FALSE,
  avatar_url TEXT,
  role user_role DEFAULT 'registered',
  seller_type seller_type DEFAULT 'owner',
  bio TEXT,
  is_suspended BOOLEAN DEFAULT FALSE,
  suspension_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. AGENCIES
CREATE TABLE IF NOT EXISTS agencies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  registration_number TEXT,
  logo_url TEXT,
  address TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  contact_phone TEXT,
  contact_email TEXT,
  website TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. AGENT PROFILES
CREATE TABLE IF NOT EXISTS agent_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  agency_id UUID REFERENCES agencies(id) ON DELETE SET NULL,
  rera_number TEXT,
  rera_state TEXT,
  experience_years INT DEFAULT 0,
  operating_cities TEXT[] DEFAULT '{}',
  id_document_url TEXT,
  rera_doc_url TEXT,
  verified_status verification_status DEFAULT 'unverified',
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PROPERTY PROJECTS (For new developments / gated communities)
CREATE TABLE IF NOT EXISTS property_projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  developer_name TEXT NOT NULL,
  rera_id TEXT,
  launch_date DATE,
  possession_date DATE,
  total_units INT,
  total_towers INT,
  project_area_acres NUMERIC(8,2),
  description TEXT,
  cover_image_url TEXT,
  brochure_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. PROPERTIES
CREATE TABLE IF NOT EXISTS properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lister_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  project_id UUID REFERENCES property_projects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL,
  transaction_type transaction_type NOT NULL,
  property_category property_category NOT NULL,
  seller_type seller_type NOT NULL DEFAULT 'owner',
  price NUMERIC(15,2) NOT NULL CHECK (price >= 0),
  currency VARCHAR(3) DEFAULT 'INR',
  maintenance_charge NUMERIC(10,2) DEFAULT 0,
  security_deposit NUMERIC(12,2) DEFAULT 0,
  is_negotiable BOOLEAN DEFAULT FALSE,
  status listing_status DEFAULT 'draft',
  moderation_notes TEXT,
  is_featured BOOLEAN DEFAULT FALSE,
  is_verified BOOLEAN DEFAULT FALSE,
  views_count INT DEFAULT 0,
  submitted_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. PROPERTY LOCATIONS
CREATE TABLE IF NOT EXISTS property_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL UNIQUE REFERENCES properties(id) ON DELETE CASCADE,
  state TEXT NOT NULL,
  city TEXT NOT NULL,
  locality TEXT NOT NULL,
  sub_locality TEXT,
  project_society_name TEXT,
  pin_code VARCHAR(10) NOT NULL,
  landmark TEXT,
  address_line TEXT NOT NULL,
  latitude NUMERIC(10,7) NOT NULL,
  longitude NUMERIC(10,7) NOT NULL,
  approx_latitude NUMERIC(10,7) NOT NULL,
  approx_longitude NUMERIC(10,7) NOT NULL,
  hide_exact_address BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. PROPERTY ATTRIBUTES & SPECIFICATIONS
CREATE TABLE IF NOT EXISTS property_attributes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL UNIQUE REFERENCES properties(id) ON DELETE CASCADE,
  bedrooms INT,
  bathrooms INT,
  balconies INT DEFAULT 0,
  carpet_area NUMERIC(10,2) NOT NULL,
  super_built_up_area NUMERIC(10,2),
  area_unit VARCHAR(20) DEFAULT 'sq_ft', -- sq_ft, sq_yard, guntha, acre, marla
  furnishing_status furnishing_status DEFAULT 'unfurnished',
  floor_number INT,
  total_floors INT,
  facing VARCHAR(20), -- North, South, East, West, North-East, etc.
  age_of_property VARCHAR(50), -- New Construction, < 1 year, 1-5 years, etc.
  available_from DATE,
  rera_id TEXT,
  amenities TEXT[] DEFAULT '{}',
  utilities TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. PROPERTY MEDIA
CREATE TABLE IF NOT EXISTS property_media (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  media_type VARCHAR(20) DEFAULT 'image', -- image, video, floor_plan, document
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  caption TEXT,
  sort_order INT DEFAULT 0,
  is_cover BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. PROPERTY VERSIONS (Immutable snapshots for audit history)
CREATE TABLE IF NOT EXISTS property_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  actor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  change_reason TEXT,
  snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. INQUIRIES & LEADS
CREATE TABLE IF NOT EXISTS inquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  sender_phone TEXT NOT NULL,
  message TEXT NOT NULL,
  scheduled_date DATE,
  status inquiry_status DEFAULT 'new',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. FAVORITES / SAVED PROPERTIES
CREATE TABLE IF NOT EXISTS favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, property_id)
);

-- 13. CONTACT / PHONE VERIFICATIONS (Secure OTP records)
CREATE TABLE IF NOT EXISTS contact_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  phone_number VARCHAR(20) NOT NULL,
  otp_code_hash VARCHAR(128) NOT NULL,
  attempts INT DEFAULT 0,
  resend_count INT DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ,
  provider VARCHAR(50) DEFAULT 'mock',
  provider_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. VERIFICATION RECORDS (Document & ownership reviews)
CREATE TABLE IF NOT EXISTS verification_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_type VARCHAR(50) NOT NULL, -- 'phone', 'agent_rera', 'property_ownership', 'identity'
  target_id UUID,
  status verification_status DEFAULT 'pending',
  document_urls TEXT[] DEFAULT '{}',
  reviewer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  review_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. LISTING REVIEWS (Moderation audit trail)
CREATE TABLE IF NOT EXISTS listing_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  decision listing_status NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. REPORTS (User complaints & fraud alerts)
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  reporter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  details TEXT,
  status VARCHAR(20) DEFAULT 'pending', -- pending, investigated, resolved, dismissed
  resolution_notes TEXT,
  resolved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 17. AUDIT LOGS (Immutable tracking of important security/admin actions)
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address VARCHAR(45),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. SYSTEM SETTINGS
CREATE TABLE IF NOT EXISTS system_settings (
  key VARCHAR(100) PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger for auto-updating updated_at timestamp
CREATE OR REPLACE FUNCTION update_timestamp_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();

CREATE OR REPLACE TRIGGER trg_properties_updated_at
BEFORE UPDATE ON properties
FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();

CREATE OR REPLACE TRIGGER trg_inquiries_updated_at
BEFORE UPDATE ON inquiries
FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
