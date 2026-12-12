BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '45s';
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
DO $phase8_preflight$
BEGIN
  IF (SELECT array_agg(version::text ORDER BY version) FROM supabase_migrations.schema_migrations)
      IS DISTINCT FROM ARRAY['001','002','003','004','005','006','007','008','009','010','011']::text[] THEN
    RAISE EXCEPTION 'Unexpected migration history; stop and reconcile';
  END IF;
END;
$phase8_preflight$;
-- Filter by the same rounded public points returned with listings.
CREATE OR REPLACE FUNCTION public.bhoomi_search(filters jsonb DEFAULT '{}', page_number integer DEFAULT 1, page_size integer DEFAULT 24)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  WITH matches AS (
    SELECT p AS prop, p.price, p.is_featured, p.is_verified, p.created_at, p.id, a.carpet_area AS attr_area
    FROM public.properties p
    JOIN public.property_locations l ON l.property_id = p.id
    JOIN public.property_attributes a ON a.property_id = p.id
    WHERE public.bhoomi_visible(p)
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
      AND (filters->>'minArea' IS NULL OR a.carpet_area >= (filters->>'minArea')::numeric)
      AND (filters->>'maxArea' IS NULL OR a.carpet_area <= (filters->>'maxArea')::numeric)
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
      CASE WHEN filters->>'sort' = 'area_desc' THEN m.attr_area END DESC,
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

-- A shared lease prevents separate processes or devices from exceeding the
-- upstream application's aggregate one request per second limit.
CREATE TABLE public.bhoomi_geocoder_lease (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  reserved_at timestamptz NOT NULL
);
ALTER TABLE public.bhoomi_geocoder_lease ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bhoomi_geocoder_lease FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.bhoomi_reserve_geocode() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  PERFORM public.bhoomi_limit('geocoder', 8);
  INSERT INTO public.bhoomi_geocoder_lease AS lease(singleton,reserved_at)
  VALUES(true,clock_timestamp())
  ON CONFLICT(singleton) DO UPDATE SET reserved_at=excluded.reserved_at
  WHERE lease.reserved_at <= clock_timestamp()-interval '1.5 seconds';
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.bhoomi_reserve_geocode() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_reserve_geocode() TO authenticated;
DO $verify_012$
BEGIN
  IF NOT coalesce((SELECT relrowsecurity FROM pg_class WHERE oid='public.bhoomi_geocoder_lease'::regclass), false)
     OR has_table_privilege('anon','public.bhoomi_geocoder_lease','SELECT')
     OR NOT has_function_privilege('authenticated','public.bhoomi_reserve_geocode()','EXECUTE') THEN
    RAISE EXCEPTION '012 geocoder permissions verification failed';
  END IF;
END;
$verify_012$;
INSERT INTO supabase_migrations.schema_migrations(version,name,statements) VALUES ('012','phase7_maps',ARRAY[$bhoomi_source_sql$-- Filter by the same rounded public points returned with listings.
CREATE OR REPLACE FUNCTION public.bhoomi_search(filters jsonb DEFAULT '{}', page_number integer DEFAULT 1, page_size integer DEFAULT 24)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  WITH matches AS (
    SELECT p AS prop, p.price, p.is_featured, p.is_verified, p.created_at, p.id, a.carpet_area AS attr_area
    FROM public.properties p
    JOIN public.property_locations l ON l.property_id = p.id
    JOIN public.property_attributes a ON a.property_id = p.id
    WHERE public.bhoomi_visible(p)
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
      AND (filters->>'minArea' IS NULL OR a.carpet_area >= (filters->>'minArea')::numeric)
      AND (filters->>'maxArea' IS NULL OR a.carpet_area <= (filters->>'maxArea')::numeric)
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
      CASE WHEN filters->>'sort' = 'area_desc' THEN m.attr_area END DESC,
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

-- A shared lease prevents separate processes or devices from exceeding the
-- upstream application's aggregate one request per second limit.
CREATE TABLE public.bhoomi_geocoder_lease (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  reserved_at timestamptz NOT NULL
);
ALTER TABLE public.bhoomi_geocoder_lease ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bhoomi_geocoder_lease FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.bhoomi_reserve_geocode() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  PERFORM public.bhoomi_limit('geocoder', 8);
  INSERT INTO public.bhoomi_geocoder_lease AS lease(singleton,reserved_at)
  VALUES(true,clock_timestamp())
  ON CONFLICT(singleton) DO UPDATE SET reserved_at=excluded.reserved_at
  WHERE lease.reserved_at <= clock_timestamp()-interval '1.5 seconds';
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.bhoomi_reserve_geocode() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_reserve_geocode() TO authenticated;$bhoomi_source_sql$]);
COMMIT;
SELECT '012 applied' AS result;
