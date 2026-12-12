BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '45s';
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
DO $phase8_preflight$
BEGIN
  IF (SELECT array_agg(version::text ORDER BY version) FROM supabase_migrations.schema_migrations)
      IS DISTINCT FROM ARRAY['001','002','003','004','005','006','007','008','009','010','011','012']::text[] THEN
    RAISE EXCEPTION 'Unexpected migration history; stop and reconcile';
  END IF;
END;
$phase8_preflight$;
CREATE TEMP TABLE phase8_original_measurements ON COMMIT DROP AS
SELECT property_id, carpet_area, super_built_up_area, area_unit, regional_convention, normalized_area_sqm
FROM public.property_attributes;
-- Store the original measurement with full numeric precision. Replace only the
-- derived column. RLS, listing RPCs and original values are retained.
CREATE FUNCTION public.bhoomi_area_sqm_factor(unit text, convention text)
RETURNS numeric LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
  SELECT CASE
    -- Older clients could supply a marla convention with any original unit.
    -- Preserve the established normalization of those fixed-unit records.
    WHEN convention IN ('marla_225','marla_272_25') AND unit IN ('sq_ft','sq_yard','acre','guntha')
      THEN CASE unit WHEN 'sq_ft' THEN 0.09290304 WHEN 'sq_yard' THEN 0.83612736
        WHEN 'acre' THEN 4046.8564224 WHEN 'guntha' THEN 101.17141056 END
    WHEN convention = 'standard' THEN CASE unit
      WHEN 'sq_ft' THEN 0.09290304
      WHEN 'sq_m' THEN 1
      WHEN 'sq_yard' THEN 0.83612736
      WHEN 'acre' THEN 4046.8564224
      WHEN 'hectare' THEN 10000
      WHEN 'decimal' THEN 40.468564224
      WHEN 'cent' THEN 40.468564224
      WHEN 'guntha' THEN 101.17141056
      WHEN 'marla' THEN 25.29285264
    END
    ELSE 0.09290304 * CASE convention
      WHEN 'assam' THEN CASE unit WHEN 'bigha' THEN 14400 WHEN 'katha' THEN 2880 WHEN 'lessa' THEN 144 END
      WHEN 'bengal' THEN CASE unit WHEN 'bigha' THEN 14400 WHEN 'katha' THEN 720 WHEN 'chhatak' THEN 45 END
      WHEN 'bihar_pucca' THEN CASE unit WHEN 'bigha' THEN 27225 WHEN 'katha' THEN 1361.25 WHEN 'dhur' THEN 68.0625 END
      WHEN 'up_pucca' THEN CASE unit WHEN 'bigha' THEN 27225 WHEN 'biswa' THEN 1361.25 END
      WHEN 'marla_272_25' THEN CASE unit WHEN 'marla' THEN 272.25 WHEN 'kanal' THEN 5445 END
      WHEN 'marla_225' THEN CASE unit WHEN 'marla' THEN 225 END
      WHEN 'guntha_1089' THEN CASE unit WHEN 'guntha' THEN 1089 END
      WHEN 'tamil_ground' THEN CASE unit WHEN 'ground' THEN 2400 END
    END
  END
$$;

ALTER TABLE public.property_attributes
  DROP CONSTRAINT valid_listing_area,
  DROP CONSTRAINT property_attributes_regional_convention_check,
  DROP COLUMN normalized_area_sqm;
ALTER TABLE public.property_attributes
  ALTER COLUMN carpet_area TYPE numeric,
  ALTER COLUMN super_built_up_area TYPE numeric,
  ADD COLUMN normalized_area_sqm numeric GENERATED ALWAYS AS (
    carpet_area * public.bhoomi_area_sqm_factor(area_unit, regional_convention)
  ) STORED,
  ADD CONSTRAINT valid_listing_area CHECK (
    carpet_area > 0 AND carpet_area < 100000000
    AND normalized_area_sqm IS NOT NULL
    AND bedrooms >= 0 AND bathrooms >= 0
    AND (super_built_up_area IS NULL OR (super_built_up_area >= 0 AND super_built_up_area < 100000000))
  ) NOT VALID;

-- Keep area search parameters in sq ft, using normalized values for all units.
-- Rental affordability uses a monthly equivalent and excludes unknown periods.
CREATE OR REPLACE FUNCTION public.bhoomi_search(filters jsonb DEFAULT '{}', page_number integer DEFAULT 1, page_size integer DEFAULT 24)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  WITH matches AS (
    SELECT p AS prop, p.price, p.is_featured, p.is_verified, p.created_at, p.id, a.normalized_area_sqm AS attr_area
    FROM public.properties p
    JOIN public.property_locations l ON l.property_id = p.id
    JOIN public.property_attributes a ON a.property_id = p.id
    WHERE public.bhoomi_visible(p)
      AND (filters->>'ids' IS NULL OR p.id::text = ANY(string_to_array(filters->>'ids', ',')))
      AND (filters->>'city' IS NULL OR lower(l.city) = lower(filters->>'city'))
      AND (filters->>'state' IS NULL OR lower(l.state) = lower(filters->>'state'))
      AND (filters->>'locality' IS NULL OR lower(l.locality) = lower(filters->>'locality'))
      AND (
        filters->>'query' IS NULL
        OR strpos(
          lower(concat_ws(' ', p.title, p.description, p.property_category::text, coalesce(p.subtype, ''), l.state, l.city, l.locality, l.pin_code)),
          lower(filters->>'query')
        ) > 0
      )
      AND (filters->>'type' IS NULL OR p.transaction_type::text = filters->>'type')
      AND (filters->>'category' IS NULL OR p.property_category::text = filters->>'category')
      AND (filters->>'minPrice' IS NULL OR p.price >= (filters->>'minPrice')::numeric)
      AND (filters->>'maxPrice' IS NULL OR p.price <= (filters->>'maxPrice')::numeric)
      AND (
        filters->>'maxMonthlyRent' IS NULL
        OR (
          p.transaction_type = 'rent'
          AND p.price * CASE p.rental_frequency
            WHEN 'day' THEN 365::numeric / 12
            WHEN 'week' THEN 52::numeric / 12
            WHEN 'month' THEN 1
            WHEN 'year' THEN 1::numeric / 12
          END <= (filters->>'maxMonthlyRent')::numeric
        )
      )
      AND (filters->>'minArea' IS NULL OR a.normalized_area_sqm >= (filters->>'minArea')::numeric * 0.09290304)
      AND (filters->>'maxArea' IS NULL OR a.normalized_area_sqm <= (filters->>'maxArea')::numeric * 0.09290304)
      AND (filters->>'maxDeposit' IS NULL OR coalesce(p.security_deposit, 0) <= (filters->>'maxDeposit')::numeric)
      AND (filters->>'verified' IS DISTINCT FROM 'true' OR p.is_verified)
      AND (filters->>'negotiable' IS DISTINCT FROM 'true' OR p.is_negotiable)
      AND (
        filters->>'student' IS DISTINCT FROM 'true'
        OR p.transaction_type = 'pg'
        OR p.property_category = 'studio'
        OR coalesce(p.subtype, '') IN ('PG Accommodation', 'Hostel', 'Single Room', 'Shared Flat')
      )
      AND (filters->>'bedrooms' IS NULL OR a.bedrooms::text = ANY(string_to_array(filters->>'bedrooms', ',')))
      AND (filters->>'bathrooms' IS NULL OR a.bathrooms::text = ANY(string_to_array(filters->>'bathrooms', ',')))
      AND (filters->>'furnishing' IS NULL OR a.furnishing_status::text = ANY(string_to_array(filters->>'furnishing', ',')))
      AND (filters->>'sellerType' IS NULL OR p.seller_type::text = ANY(string_to_array(filters->>'sellerType', ',')))
      AND (
        filters->>'amenities' IS NULL
        OR (
          SELECT bool_and(
            req = ANY(coalesce(a.amenities, ARRAY[]::text[]) || coalesce(a.utilities, ARRAY[]::text[]))
          )
          FROM unnest(string_to_array(filters->>'amenities', ',')) AS req
        )
      )
      AND (
        filters->>'north' IS NULL
        OR (
          round(l.latitude, 2) BETWEEN (filters->>'south')::numeric AND (filters->>'north')::numeric
          AND round(l.longitude, 2) BETWEEN (filters->>'west')::numeric AND (filters->>'east')::numeric
        )
      )
      AND (
        filters->>'collegeLat' IS NULL
        OR filters->>'collegeLng' IS NULL
        OR filters->>'maxDistanceKm' IS NULL
        OR ST_DWithin(
          ST_SetSRID(ST_MakePoint(round(l.longitude,2),round(l.latitude,2)),4326)::geography,
          ST_SetSRID(ST_MakePoint((filters->>'collegeLng')::numeric,(filters->>'collegeLat')::numeric),4326)::geography,
          (filters->>'maxDistanceKm')::numeric * 1000
        )
      )
      AND (
        NOT (filters ?& ARRAY['nearLat','nearLng','nearRadiusKm'])
        OR ST_DWithin(
          ST_SetSRID(ST_MakePoint(round(l.longitude,2),round(l.latitude,2)),4326)::geography,
          ST_SetSRID(ST_MakePoint((filters->>'nearLng')::numeric,(filters->>'nearLat')::numeric),4326)::geography,
          (filters->>'nearRadiusKm')::numeric * 1000
        )
      )
  ), results AS (
    SELECT m.* FROM matches m
    ORDER BY
      CASE WHEN filters->>'sort' = 'price_asc' THEN m.price END ASC,
      CASE WHEN filters->>'sort' = 'price_desc' THEN m.price END DESC,
      CASE WHEN filters->>'sort' = 'area_desc' THEN m.attr_area END DESC NULLS LAST,
      CASE WHEN filters->>'sort' = 'relevance' THEN (CASE WHEN m.is_featured THEN 2 ELSE 0 END + CASE WHEN m.is_verified THEN 1 ELSE 0 END) END DESC,
      m.created_at DESC,
      m.id
    LIMIT greatest(1, least(page_size, 100))
    OFFSET (greatest(1, least(page_number, 10000)) - 1) * greatest(1, least(page_size, 100))
  )
  SELECT jsonb_build_object(
    'data',
    coalesce((SELECT jsonb_agg(public.bhoomi_listing(r.prop)) FROM results r), '[]'::jsonb),
    'total',
    (SELECT count(*) FROM matches)
  )
$$;
DO $verify_013$
BEGIN
  IF EXISTS (SELECT FROM pg_temp.phase8_original_measurements old
    LEFT JOIN public.property_attributes updated USING (property_id)
    WHERE (old.carpet_area, old.super_built_up_area, old.area_unit, old.regional_convention, old.normalized_area_sqm)
      IS DISTINCT FROM (updated.carpet_area, updated.super_built_up_area, updated.area_unit, updated.regional_convention, updated.normalized_area_sqm))
    OR public.bhoomi_area_sqm_factor('katha','assam') IS DISTINCT FROM 267.5607552::numeric
    OR public.bhoomi_area_sqm_factor('katha','bengal') IS DISTINCT FROM 66.8901888::numeric
    OR NOT has_function_privilege('anon','public.bhoomi_search(jsonb,integer,integer)','EXECUTE') THEN
    RAISE EXCEPTION '013 data or search verification failed';
  END IF;
END;
$verify_013$;
INSERT INTO supabase_migrations.schema_migrations(version,name,statements) VALUES ('013','phase8_property_tools',ARRAY[$bhoomi_source_sql$-- Store the original measurement with full numeric precision. Replace only the
-- derived column. RLS, listing RPCs and original values are retained.
CREATE FUNCTION public.bhoomi_area_sqm_factor(unit text, convention text)
RETURNS numeric LANGUAGE sql IMMUTABLE STRICT SET search_path='' AS $$
  SELECT CASE
    -- Older clients could supply a marla convention with any original unit.
    -- Preserve the established normalization of those fixed-unit records.
    WHEN convention IN ('marla_225','marla_272_25') AND unit IN ('sq_ft','sq_yard','acre','guntha')
      THEN CASE unit WHEN 'sq_ft' THEN 0.09290304 WHEN 'sq_yard' THEN 0.83612736
        WHEN 'acre' THEN 4046.8564224 WHEN 'guntha' THEN 101.17141056 END
    WHEN convention = 'standard' THEN CASE unit
      WHEN 'sq_ft' THEN 0.09290304
      WHEN 'sq_m' THEN 1
      WHEN 'sq_yard' THEN 0.83612736
      WHEN 'acre' THEN 4046.8564224
      WHEN 'hectare' THEN 10000
      WHEN 'decimal' THEN 40.468564224
      WHEN 'cent' THEN 40.468564224
      WHEN 'guntha' THEN 101.17141056
      WHEN 'marla' THEN 25.29285264
    END
    ELSE 0.09290304 * CASE convention
      WHEN 'assam' THEN CASE unit WHEN 'bigha' THEN 14400 WHEN 'katha' THEN 2880 WHEN 'lessa' THEN 144 END
      WHEN 'bengal' THEN CASE unit WHEN 'bigha' THEN 14400 WHEN 'katha' THEN 720 WHEN 'chhatak' THEN 45 END
      WHEN 'bihar_pucca' THEN CASE unit WHEN 'bigha' THEN 27225 WHEN 'katha' THEN 1361.25 WHEN 'dhur' THEN 68.0625 END
      WHEN 'up_pucca' THEN CASE unit WHEN 'bigha' THEN 27225 WHEN 'biswa' THEN 1361.25 END
      WHEN 'marla_272_25' THEN CASE unit WHEN 'marla' THEN 272.25 WHEN 'kanal' THEN 5445 END
      WHEN 'marla_225' THEN CASE unit WHEN 'marla' THEN 225 END
      WHEN 'guntha_1089' THEN CASE unit WHEN 'guntha' THEN 1089 END
      WHEN 'tamil_ground' THEN CASE unit WHEN 'ground' THEN 2400 END
    END
  END
$$;

ALTER TABLE public.property_attributes
  DROP CONSTRAINT valid_listing_area,
  DROP CONSTRAINT property_attributes_regional_convention_check,
  DROP COLUMN normalized_area_sqm;
ALTER TABLE public.property_attributes
  ALTER COLUMN carpet_area TYPE numeric,
  ALTER COLUMN super_built_up_area TYPE numeric,
  ADD COLUMN normalized_area_sqm numeric GENERATED ALWAYS AS (
    carpet_area * public.bhoomi_area_sqm_factor(area_unit, regional_convention)
  ) STORED,
  ADD CONSTRAINT valid_listing_area CHECK (
    carpet_area > 0 AND carpet_area < 100000000
    AND normalized_area_sqm IS NOT NULL
    AND bedrooms >= 0 AND bathrooms >= 0
    AND (super_built_up_area IS NULL OR (super_built_up_area >= 0 AND super_built_up_area < 100000000))
  ) NOT VALID;

-- Keep area search parameters in sq ft, using normalized values for all units.
-- Rental affordability uses a monthly equivalent and excludes unknown periods.
CREATE OR REPLACE FUNCTION public.bhoomi_search(filters jsonb DEFAULT '{}', page_number integer DEFAULT 1, page_size integer DEFAULT 24)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  WITH matches AS (
    SELECT p AS prop, p.price, p.is_featured, p.is_verified, p.created_at, p.id, a.normalized_area_sqm AS attr_area
    FROM public.properties p
    JOIN public.property_locations l ON l.property_id = p.id
    JOIN public.property_attributes a ON a.property_id = p.id
    WHERE public.bhoomi_visible(p)
      AND (filters->>'ids' IS NULL OR p.id::text = ANY(string_to_array(filters->>'ids', ',')))
      AND (filters->>'city' IS NULL OR lower(l.city) = lower(filters->>'city'))
      AND (filters->>'state' IS NULL OR lower(l.state) = lower(filters->>'state'))
      AND (filters->>'locality' IS NULL OR lower(l.locality) = lower(filters->>'locality'))
      AND (
        filters->>'query' IS NULL
        OR strpos(
          lower(concat_ws(' ', p.title, p.description, p.property_category::text, coalesce(p.subtype, ''), l.state, l.city, l.locality, l.pin_code)),
          lower(filters->>'query')
        ) > 0
      )
      AND (filters->>'type' IS NULL OR p.transaction_type::text = filters->>'type')
      AND (filters->>'category' IS NULL OR p.property_category::text = filters->>'category')
      AND (filters->>'minPrice' IS NULL OR p.price >= (filters->>'minPrice')::numeric)
      AND (filters->>'maxPrice' IS NULL OR p.price <= (filters->>'maxPrice')::numeric)
      AND (
        filters->>'maxMonthlyRent' IS NULL
        OR (
          p.transaction_type = 'rent'
          AND p.price * CASE p.rental_frequency
            WHEN 'day' THEN 365::numeric / 12
            WHEN 'week' THEN 52::numeric / 12
            WHEN 'month' THEN 1
            WHEN 'year' THEN 1::numeric / 12
          END <= (filters->>'maxMonthlyRent')::numeric
        )
      )
      AND (filters->>'minArea' IS NULL OR a.normalized_area_sqm >= (filters->>'minArea')::numeric * 0.09290304)
      AND (filters->>'maxArea' IS NULL OR a.normalized_area_sqm <= (filters->>'maxArea')::numeric * 0.09290304)
      AND (filters->>'maxDeposit' IS NULL OR coalesce(p.security_deposit, 0) <= (filters->>'maxDeposit')::numeric)
      AND (filters->>'verified' IS DISTINCT FROM 'true' OR p.is_verified)
      AND (filters->>'negotiable' IS DISTINCT FROM 'true' OR p.is_negotiable)
      AND (
        filters->>'student' IS DISTINCT FROM 'true'
        OR p.transaction_type = 'pg'
        OR p.property_category = 'studio'
        OR coalesce(p.subtype, '') IN ('PG Accommodation', 'Hostel', 'Single Room', 'Shared Flat')
      )
      AND (filters->>'bedrooms' IS NULL OR a.bedrooms::text = ANY(string_to_array(filters->>'bedrooms', ',')))
      AND (filters->>'bathrooms' IS NULL OR a.bathrooms::text = ANY(string_to_array(filters->>'bathrooms', ',')))
      AND (filters->>'furnishing' IS NULL OR a.furnishing_status::text = ANY(string_to_array(filters->>'furnishing', ',')))
      AND (filters->>'sellerType' IS NULL OR p.seller_type::text = ANY(string_to_array(filters->>'sellerType', ',')))
      AND (
        filters->>'amenities' IS NULL
        OR (
          SELECT bool_and(
            req = ANY(coalesce(a.amenities, ARRAY[]::text[]) || coalesce(a.utilities, ARRAY[]::text[]))
          )
          FROM unnest(string_to_array(filters->>'amenities', ',')) AS req
        )
      )
      AND (
        filters->>'north' IS NULL
        OR (
          round(l.latitude, 2) BETWEEN (filters->>'south')::numeric AND (filters->>'north')::numeric
          AND round(l.longitude, 2) BETWEEN (filters->>'west')::numeric AND (filters->>'east')::numeric
        )
      )
      AND (
        filters->>'collegeLat' IS NULL
        OR filters->>'collegeLng' IS NULL
        OR filters->>'maxDistanceKm' IS NULL
        OR ST_DWithin(
          ST_SetSRID(ST_MakePoint(round(l.longitude,2),round(l.latitude,2)),4326)::geography,
          ST_SetSRID(ST_MakePoint((filters->>'collegeLng')::numeric,(filters->>'collegeLat')::numeric),4326)::geography,
          (filters->>'maxDistanceKm')::numeric * 1000
        )
      )
      AND (
        NOT (filters ?& ARRAY['nearLat','nearLng','nearRadiusKm'])
        OR ST_DWithin(
          ST_SetSRID(ST_MakePoint(round(l.longitude,2),round(l.latitude,2)),4326)::geography,
          ST_SetSRID(ST_MakePoint((filters->>'nearLng')::numeric,(filters->>'nearLat')::numeric),4326)::geography,
          (filters->>'nearRadiusKm')::numeric * 1000
        )
      )
  ), results AS (
    SELECT m.* FROM matches m
    ORDER BY
      CASE WHEN filters->>'sort' = 'price_asc' THEN m.price END ASC,
      CASE WHEN filters->>'sort' = 'price_desc' THEN m.price END DESC,
      CASE WHEN filters->>'sort' = 'area_desc' THEN m.attr_area END DESC NULLS LAST,
      CASE WHEN filters->>'sort' = 'relevance' THEN (CASE WHEN m.is_featured THEN 2 ELSE 0 END + CASE WHEN m.is_verified THEN 1 ELSE 0 END) END DESC,
      m.created_at DESC,
      m.id
    LIMIT greatest(1, least(page_size, 100))
    OFFSET (greatest(1, least(page_number, 10000)) - 1) * greatest(1, least(page_size, 100))
  )
  SELECT jsonb_build_object(
    'data',
    coalesce((SELECT jsonb_agg(public.bhoomi_listing(r.prop)) FROM results r), '[]'::jsonb),
    'total',
    (SELECT count(*) FROM matches)
  )
$$;$bhoomi_source_sql$]);
COMMIT;
SELECT '013 applied' AS result;
