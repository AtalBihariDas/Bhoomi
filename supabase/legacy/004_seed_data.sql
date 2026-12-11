-- ==============================================================================
-- BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
-- Migration 004: Seed Data (Profiles & Master Structure Only - Zero Demo Properties)
-- ==============================================================================

-- Seed Demo Users & Listers
-- Note: In production Supabase, users exist in auth.users.
-- For our testing environment, we create verified and role profiles:
-- Admin User: 00000000-0000-0000-0000-000000000001
-- Moderator User: 00000000-0000-0000-0000-000000000002
-- Verified Owner: 00000000-0000-0000-0000-000000000003
-- Verified Agent: 00000000-0000-0000-0000-000000000004
-- Unverified Owner: 00000000-0000-0000-0000-000000000005

INSERT INTO profiles (id, email, full_name, phone, phone_verified, role, seller_type, bio)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'admin@example.com', 'Demo Administrator', '+12025550100', TRUE, 'admin', 'owner', 'Platform Principal Administrator'),
  ('00000000-0000-0000-0000-000000000002', 'moderator@example.com', 'Demo Moderator', '+12025550101', TRUE, 'moderator', 'owner', 'Senior Listing Compliance Lead'),
  ('00000000-0000-0000-0000-000000000003', 'owner@example.com', 'Demo Owner', '+12025550102', TRUE, 'owner', 'owner', 'Individual property owner in Mumbai and Pune.'),
  ('00000000-0000-0000-0000-000000000004', 'agent@example.com', 'Demo Agent', '+12025550103', TRUE, 'agent', 'agent', 'Certified RERA Real Estate Consultant covering Bengaluru & Hyderabad.'),
  ('00000000-0000-0000-0000-000000000005', 'visitor@example.com', 'Demo Visitor', '+12025550104', FALSE, 'registered', 'owner', 'New owner account, pending phone verification.')
ON CONFLICT (id) DO NOTHING;

-- Seed Agency & Agent Profile
INSERT INTO agencies (id, name, registration_number, address, city, state, contact_phone, contact_email, is_verified)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Vanguard Prime Realty Advisors', 'MAHA-AGY-2023-449', '14th Floor, Maker Chambers V, Nariman Point', 'Mumbai', 'Maharashtra', '+12025550105', 'agency@example.com', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO agent_profiles (id, profile_id, agency_id, rera_number, rera_state, experience_years, operating_cities, verified_status, verified_at)
VALUES
  ('ap000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'PRM/KA/RERA/1251/310/AG/210920', 'Karnataka', 8, ARRAY['Bengaluru', 'Hyderabad'], 'verified', NOW())
ON CONFLICT (id) DO NOTHING;

-- Seed Verified Projects
INSERT INTO property_projects (id, name, developer_name, rera_id, launch_date, possession_date, total_units, total_towers, project_area_acres, description, cover_image_url)
VALUES
  (
    'p0000000-0000-0000-0000-000000000001',
    'The Sovereign Palm Greens',
    'Godrej Properties & Sovereign Infra',
    'PRM/KA/RERA/1251/308/PR/190822/002821',
    '2022-04-01',
    '2026-12-31',
    480,
    4,
    12.5,
    'Ultra-luxury sustainable high-rise residential residences in Whitefield, Bangalore with biophilic gardens, olympic clubhouse, and smart home automation.',
    'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&auto=format&fit=crop&q=80'
  ),
  (
    'p0000000-0000-0000-0000-000000000002',
    'Oberoi Sky City & Towers',
    'Oberoi Realty',
    'P51800003582',
    '2021-01-15',
    '2025-06-30',
    750,
    6,
    25.0,
    'Integrated 25-acre luxury township in Borivali East, Mumbai adjacent to Western Express Highway and national park views.',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80'
  )
ON CONFLICT (id) DO NOTHING;

-- Seed Audit Log
INSERT INTO audit_logs (
  actor_id, action, entity_type, entity_id, details
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'SYSTEM_INITIALIZED',
  'system',
  NULL,
  jsonb_build_object(
    'message', 'Pan-India Real Estate Exchange initialized with clean inventory.',
    'status', 'ready_for_listers'
  )
) ON CONFLICT (id) DO NOTHING;
