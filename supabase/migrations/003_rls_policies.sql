-- ==============================================================================
-- BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
-- Migration 003: Row Level Security (RLS) Policies
-- ==============================================================================

-- 1. Enable RLS on all sensitive tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is admin/moderator
CREATE OR REPLACE FUNCTION is_staff_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'moderator')
      AND is_suspended = FALSE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. PROFILES POLICIES
-- Anyone can view public seller profiles
CREATE POLICY "Public profiles are viewable by everyone"
ON profiles FOR SELECT
USING (is_suspended = FALSE);

-- Users can update only their own profile
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND role = (SELECT role FROM profiles WHERE id = auth.uid()) -- Cannot escalate own role
);

-- Staff/Admins can view and manage all profiles
CREATE POLICY "Staff can manage profiles"
ON profiles FOR ALL
TO authenticated
USING (is_staff_or_admin());

-- 3. PROPERTIES POLICIES
-- Anyone can view published listings
CREATE POLICY "Public can view published properties"
ON properties FOR SELECT
USING (status = 'published');

-- Listers can view all their own properties regardless of status
CREATE POLICY "Listers can view own properties"
ON properties FOR SELECT
TO authenticated
USING (auth.uid() = lister_id);

-- Listers can insert their own properties (starts as draft or pending_review)
CREATE POLICY "Listers can create properties"
ON properties FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = lister_id
  AND status IN ('draft', 'pending_review')
);

-- Listers can update their own properties, but CANNOT self-approve
CREATE POLICY "Listers can update own properties"
ON properties FOR UPDATE
TO authenticated
USING (auth.uid() = lister_id)
WITH CHECK (
  auth.uid() = lister_id
  AND (
    -- If property was published, updating it should flag it or preserve status without self-verifying
    status IN ('draft', 'pending_review', 'paused', 'sold', 'rented')
  )
);

-- Staff/Admins can view and moderate all properties
CREATE POLICY "Staff can manage all properties"
ON properties FOR ALL
TO authenticated
USING (is_staff_or_admin());

-- 4. PROPERTY LOCATIONS, ATTRIBUTES & MEDIA POLICIES
-- Public can view locations for published properties
CREATE POLICY "Public can view locations of published properties"
ON property_locations FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_locations.property_id
      AND properties.status = 'published'
  )
);

-- Listers can view their own property locations
CREATE POLICY "Listers can view own property locations"
ON property_locations FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_locations.property_id
      AND properties.lister_id = auth.uid()
  )
);

CREATE POLICY "Listers can insert own property locations"
ON property_locations FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_locations.property_id
      AND properties.lister_id = auth.uid()
  )
);

CREATE POLICY "Listers can update own property locations"
ON property_locations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_locations.property_id
      AND properties.lister_id = auth.uid()
  )
);

CREATE POLICY "Staff can manage all property locations"
ON property_locations FOR ALL
TO authenticated
USING (is_staff_or_admin());

-- Repeat for Attributes
CREATE POLICY "Public can view attributes of published properties"
ON property_attributes FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_attributes.property_id
      AND properties.status = 'published'
  )
);

CREATE POLICY "Listers can view own attributes"
ON property_attributes FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_attributes.property_id
      AND properties.lister_id = auth.uid()
  )
);

CREATE POLICY "Listers can manage own attributes"
ON property_attributes FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_attributes.property_id
      AND properties.lister_id = auth.uid()
  )
);

CREATE POLICY "Staff can manage all attributes"
ON property_attributes FOR ALL
TO authenticated
USING (is_staff_or_admin());

-- Repeat for Media
CREATE POLICY "Public can view media of published properties"
ON property_media FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_media.property_id
      AND properties.status = 'published'
  )
);

CREATE POLICY "Listers can manage own property media"
ON property_media FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_media.property_id
      AND properties.lister_id = auth.uid()
  )
);

CREATE POLICY "Staff can manage all media"
ON property_media FOR ALL
TO authenticated
USING (is_staff_or_admin());

-- 5. PROPERTY VERSIONS (Immutable snapshots)
CREATE POLICY "Listers and staff can view version history"
ON property_versions FOR SELECT
TO authenticated
USING (
  is_staff_or_admin() OR
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = property_versions.property_id
      AND properties.lister_id = auth.uid()
  )
);

CREATE POLICY "System/Listers can insert version snapshots"
ON property_versions FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = actor_id
);

-- Note: NO UPDATE OR DELETE policies exist for property_versions to preserve immutable audit trail!

-- 6. INQUIRIES POLICIES
-- Sender can view inquiries they created
CREATE POLICY "Sender can view own sent inquiries"
ON inquiries FOR SELECT
TO authenticated
USING (sender_id = auth.uid());

-- Property lister can view inquiries received for their property
CREATE POLICY "Lister can view inquiries for own properties"
ON inquiries FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = inquiries.property_id
      AND properties.lister_id = auth.uid()
  )
);

-- Anyone (including guests) can insert an inquiry
CREATE POLICY "Anyone can create inquiry"
ON inquiries FOR INSERT
WITH CHECK (true);

-- Only lister or staff can update inquiry status
CREATE POLICY "Lister or staff can update inquiry status"
ON inquiries FOR UPDATE
TO authenticated
USING (
  is_staff_or_admin() OR
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = inquiries.property_id
      AND properties.lister_id = auth.uid()
  )
);

-- 7. FAVORITES POLICIES
CREATE POLICY "Users can manage own favorites"
ON favorites FOR ALL
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- 8. VERIFICATION RECORDS POLICIES (Private documents)
CREATE POLICY "Users can view own verification records"
ON verification_records FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can submit verification records"
ON verification_records FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Staff can manage all verification records"
ON verification_records FOR ALL
TO authenticated
USING (is_staff_or_admin());

-- 9. AUDIT LOGS POLICIES (Append-only)
CREATE POLICY "Staff can view audit logs"
ON audit_logs FOR SELECT
TO authenticated
USING (is_staff_or_admin());

CREATE POLICY "System/Users can insert audit logs"
ON audit_logs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = actor_id);
-- No UPDATE or DELETE allowed for audit_logs
