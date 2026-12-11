-- ==============================================================================
-- BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
-- Migration 002: PostGIS Spatial Queries & Indexes
-- ==============================================================================

-- Enable PostGIS extension if available
CREATE EXTENSION IF NOT EXISTS postgis;
SET LOCAL search_path TO public, extensions;

-- Add geography column to property_locations for spatial queries
DO $$ BEGIN
  ALTER TABLE property_locations
  ADD COLUMN IF NOT EXISTS geom GEOGRAPHY(Point, 4326);
EXCEPTION
  WHEN undefined_object THEN
    RAISE NOTICE 'PostGIS geography type not available, relying on lat/long indexing';
END $$;

-- Populate geom from lat/long if PostGIS is present
DO $$ BEGIN
  UPDATE property_locations
  SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  WHERE geom IS NULL AND latitude IS NOT NULL AND longitude IS NOT NULL;
EXCEPTION
  WHEN undefined_function THEN
    RAISE NOTICE 'ST_MakePoint not available in standard non-spatial mode';
END $$;

-- Create GIST spatial index on geography if column exists
DO $$ BEGIN
  CREATE INDEX IF NOT EXISTS idx_property_locations_geom
  ON property_locations USING GIST (geom);
EXCEPTION
  WHEN undefined_object THEN null;
  WHEN undefined_column THEN null;
END $$;

-- Standard B-Tree Indexes for High Performance Queries
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_lister_id ON properties(lister_id);
CREATE INDEX IF NOT EXISTS idx_properties_transaction_type ON properties(transaction_type);
CREATE INDEX IF NOT EXISTS idx_properties_category ON properties(property_category);
CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
CREATE INDEX IF NOT EXISTS idx_properties_published_at ON properties(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_properties_featured ON properties(is_featured) WHERE is_featured = TRUE;

CREATE INDEX IF NOT EXISTS idx_property_locations_city ON property_locations(city);
CREATE INDEX IF NOT EXISTS idx_property_locations_state ON property_locations(state);
CREATE INDEX IF NOT EXISTS idx_property_locations_locality ON property_locations(locality);
CREATE INDEX IF NOT EXISTS idx_property_locations_pin ON property_locations(pin_code);
CREATE INDEX IF NOT EXISTS idx_property_locations_lat_lng ON property_locations(latitude, longitude);

CREATE INDEX IF NOT EXISTS idx_property_attributes_bedrooms ON property_attributes(bedrooms);
CREATE INDEX IF NOT EXISTS idx_property_attributes_furnishing ON property_attributes(furnishing_status);

CREATE INDEX IF NOT EXISTS idx_inquiries_property_id ON inquiries(property_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_sender_id ON inquiries(sender_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_property_versions_property_id ON property_versions(property_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Trigger to auto-populate geom on property_locations insert or update
CREATE OR REPLACE FUNCTION set_property_location_geom()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND (NEW.latitude <> OLD.latitude OR NEW.longitude <> OLD.longitude)) THEN
    BEGIN
      NEW.geom = ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    EXCEPTION
      WHEN undefined_function THEN
        -- PostGIS not enabled in environment, proceed with lat/lng
        NULL;
    END;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_set_property_location_geom
BEFORE INSERT OR UPDATE OF latitude, longitude ON property_locations
FOR EACH ROW EXECUTE FUNCTION set_property_location_geom();

-- Duplicate Property Detection Function (Proximity < 100 meters + Price similarity)
CREATE OR REPLACE FUNCTION find_potential_duplicates(
  p_latitude NUMERIC,
  p_longitude NUMERIC,
  p_price NUMERIC,
  p_exclude_property_id UUID DEFAULT NULL
)
RETURNS TABLE (
  property_id UUID,
  title TEXT,
  price NUMERIC,
  distance_meters NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.title,
    p.price,
    ROUND((
      6371000 * acos(
        cos(radians(p_latitude)) * cos(radians(pl.latitude)) *
        cos(radians(pl.longitude) - radians(p_longitude)) +
        sin(radians(p_latitude)) * sin(radians(pl.latitude))
      )
    )::numeric, 2) AS distance_meters
  FROM properties p
  JOIN property_locations pl ON pl.property_id = p.id
  WHERE (p_exclude_property_id IS NULL OR p.id <> p_exclude_property_id)
    AND p.status IN ('published', 'pending_review')
    AND pl.latitude BETWEEN (p_latitude - 0.002) AND (p_latitude + 0.002)
    AND pl.longitude BETWEEN (p_longitude - 0.002) AND (p_longitude + 0.002)
    AND ABS(p.price - p_price) <= (p_price * 0.15) -- within 15% price band
  ORDER BY distance_meters ASC
  LIMIT 5;
END;
$$ LANGUAGE plpgsql;
