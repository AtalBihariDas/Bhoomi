BEGIN;

-- Allow authenticated owners to remove their own unreferenced (abandoned) uploads.
DROP POLICY IF EXISTS bhoomi_property_image_delete ON storage.objects;
CREATE POLICY bhoomi_property_image_delete ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'property-images'
    AND split_part(name, '/', 1) = public.bhoomi_member()::text
    AND NOT EXISTS (SELECT FROM public.property_images pi WHERE pi.storage_path = name)
  );

-- Respect lister's hide_exact_address preference in public listing projections.
CREATE OR REPLACE FUNCTION public.bhoomi_listing(p public.properties, private_fields boolean DEFAULT false) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT (CASE WHEN private_fields THEN to_jsonb(p) ELSE to_jsonb(p)-'moderation_notes'-'lister_id' END)
    || jsonb_build_object(
      'location', (SELECT CASE WHEN private_fields THEN to_jsonb(l)-'geom' ELSE jsonb_build_object(
        'state',l.state,'city',l.city,'locality',l.locality,'pin_code',l.pin_code,
        'hide_exact_address',l.hide_exact_address,
        'address_line', CASE WHEN l.hide_exact_address THEN NULL ELSE l.address_line END,
        'latitude',round(l.latitude,2),'longitude',round(l.longitude,2),
        'approx_latitude',round(l.latitude,2),'approx_longitude',round(l.longitude,2)
      ) END FROM public.property_locations l WHERE l.property_id=p.id),
      'attributes',(SELECT to_jsonb(a) FROM public.property_attributes a WHERE a.property_id=p.id),
      'media',coalesce((SELECT jsonb_agg((to_jsonb(i)-'storage_path'-'thumbnail_url') ||
        CASE WHEN i.storage_path IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('url','/api/property-images/'||i.id) END
        ORDER BY i.sort_order,i.id) FROM public.property_images i
        WHERE i.property_id=p.id AND i.media_type='image'
        AND (i.storage_path IS NOT NULL OR i.url ~ '^https://(images|plus)\.unsplash\.com/')), '[]'::jsonb)
    )
$$;

-- Respect hide_exact_address and utilities when creating listings.
CREATE OR REPLACE FUNCTION public.bhoomi_write_listing(payload jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('listing',8); p public.properties;
  l jsonb:=payload->'location'; a jsonb:=payload->'attributes'; img jsonb; path text; image_id uuid;
BEGIN
  IF octet_length(payload::text)>20000 OR
    coalesce(payload->>'status','') NOT IN ('draft','pending_review') OR
    coalesce(length(btrim(payload->>'title')),0) NOT BETWEEN 1 AND 160 OR
    coalesce(length(btrim(payload->>'description')),0) NOT BETWEEN 1 AND 6000 OR
    coalesce(length(btrim(l->>'city')),0) NOT BETWEEN 1 AND 100 OR
    coalesce(length(btrim(l->>'state')),0) NOT BETWEEN 1 AND 100 OR
    coalesce(length(btrim(l->>'locality')),0) NOT BETWEEN 1 AND 160 OR
    coalesce(l->>'pin_code','') !~ '^[1-9][0-9]{5}$' OR
    jsonb_array_length(coalesce(payload->'media','[]'))>10
  THEN RAISE EXCEPTION 'Invalid listing' USING ERRCODE='22023'; END IF;
  INSERT INTO public.properties(lister_id,title,slug,description,transaction_type,property_category,subtype,
    seller_type,price,maintenance_charge,security_deposit,is_negotiable,status,rental_frequency,submitted_at,expires_at)
  VALUES(actor,btrim(payload->>'title'),gen_random_uuid()::text,btrim(payload->>'description'),
    (payload->>'transaction_type')::public.transaction_type,(payload->>'property_category')::public.property_category,
    left(payload->>'subtype',100),coalesce((payload->>'seller_type')::public.seller_type,'owner'),(payload->>'price')::numeric,
    coalesce((payload->>'maintenance_charge')::numeric,0),coalesce((payload->>'security_deposit')::numeric,0),
    coalesce((payload->>'is_negotiable')::boolean,false),(payload->>'status')::public.listing_status,
    CASE WHEN payload->>'transaction_type' IN ('rent','lease','pg') THEN coalesce(payload->>'rental_frequency','month') END,
    CASE WHEN payload->>'status'='pending_review' THEN now() END,(payload->>'expires_at')::timestamptz)
  RETURNING * INTO p;

  INSERT INTO public.property_locations(property_id,state,city,locality,sub_locality,project_society_name,
    pin_code,landmark,address_line,latitude,longitude,approx_latitude,approx_longitude,hide_exact_address)
  VALUES(p.id,btrim(l->>'state'),btrim(l->>'city'),btrim(l->>'locality'),left(l->>'sub_locality',120),
    left(l->>'project_society_name',160),l->>'pin_code',left(l->>'landmark',160),left(coalesce(l->>'address_line',''),300),
    (l->>'latitude')::numeric,(l->>'longitude')::numeric,round((l->>'latitude')::numeric,2),
    round((l->>'longitude')::numeric,2),coalesce((l->>'hide_exact_address')::boolean,true));
  INSERT INTO public.property_attributes(property_id,bedrooms,bathrooms,balconies,carpet_area,super_built_up_area,area_unit,
    furnishing_status,floor_number,total_floors,facing,age_of_property,rera_id,amenities,utilities,measurement_type,regional_convention)
  VALUES(p.id,(a->>'bedrooms')::int,(a->>'bathrooms')::int,(a->>'balconies')::int,(a->>'carpet_area')::numeric,
    (a->>'super_built_up_area')::numeric,coalesce(a->>'area_unit','sq_ft'),
    coalesce((a->>'furnishing_status')::public.furnishing_status,'unfurnished'),(a->>'floor_number')::int,
    (a->>'total_floors')::int,left(a->>'facing',20),left(a->>'age_of_property',50),left(a->>'rera_id',80),
    ARRAY(SELECT left(x,80) FROM jsonb_array_elements_text(coalesce(a->'amenities','[]')) x LIMIT 40),
    ARRAY(SELECT left(x,80) FROM jsonb_array_elements_text(coalesce(a->'utilities','[]')) x LIMIT 40),
    coalesce(a->>'measurement_type',CASE WHEN p.property_category IN ('plot_land','commercial_land') THEN 'land' ELSE 'carpet' END),
    coalesce(a->>'regional_convention','standard'));
  FOR img IN SELECT * FROM jsonb_array_elements(coalesce(payload->'media','[]')) LOOP
    path:=img->>'storage_path'; image_id:=gen_random_uuid();
    IF path IS NOT NULL THEN
      IF split_part(path,'/',1)<>actor::text OR NOT EXISTS (
        SELECT FROM storage.objects o WHERE o.bucket_id='property-images' AND o.name=path
      ) THEN RAISE insufficient_privilege; END IF;
    ELSIF coalesce(img->>'url','') !~ '^https://(images|plus)\.unsplash\.com/[^[:space:]]+$' THEN
      RAISE EXCEPTION 'Unsupported image' USING ERRCODE='22023';
    END IF;
    INSERT INTO public.property_images(id,property_id,url,caption,sort_order,is_cover,storage_path)
    VALUES(image_id,p.id,coalesce(CASE WHEN path IS NOT NULL THEN '/api/property-images/'||image_id END,img->>'url'),
      left(img->>'caption',160),(SELECT count(*) FROM public.property_images WHERE property_id=p.id),
      NOT EXISTS(SELECT FROM public.property_images WHERE property_id=p.id),path);
  END LOOP;
  INSERT INTO public.listing_status_history(property_id,actor_id,status) VALUES(p.id,actor,p.status);
  INSERT INTO public.property_versions(property_id,actor_id,version_number,change_reason,snapshot)
    VALUES(p.id,actor,1,'Created',public.bhoomi_listing(p,true));
  RETURN public.bhoomi_listing(p,true);
END $$;

-- Allow listers to archive their own non-archived listings.
CREATE OR REPLACE FUNCTION public.bhoomi_change_status(listing_id uuid, next_status public.listing_status, notes text DEFAULT '', moderation boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('listing_status',15); p public.properties; previous public.listing_status;
BEGIN
  SELECT * INTO p FROM public.properties WHERE id=listing_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  previous:=p.status;
  IF moderation THEN
    IF NOT public.bhoomi_staff() THEN RAISE insufficient_privilege; END IF;
    IF p.status<>'pending_review' OR next_status NOT IN ('published','rejected','changes_requested')
      THEN RAISE EXCEPTION 'Invalid status transition' USING ERRCODE='PT409'; END IF;
    INSERT INTO public.listing_reviews(property_id,reviewer_id,decision,notes) VALUES(p.id,actor,next_status,left(notes,2000));
    INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details)
      VALUES(actor,'listing_moderation','property',p.id,jsonb_build_object('status',next_status));
    INSERT INTO public.notifications(user_id,kind,payload)
      VALUES(p.lister_id,'listing_moderated',jsonb_build_object('property_id',p.id,'status',next_status));
  ELSE
    IF p.lister_id<>actor THEN RAISE insufficient_privilege; END IF;
    IF NOT coalesce(
      (p.status <> 'archived' AND next_status = 'archived')
      OR (p.status IN ('draft','changes_requested','rejected') AND next_status='pending_review')
      OR (p.status='published' AND next_status IN ('paused','sold','rented'))
      OR (p.status='paused' AND next_status='published' AND p.published_at IS NOT NULL
        AND (p.expires_at IS NULL OR p.expires_at>now())),false)
    THEN RAISE EXCEPTION 'Invalid status transition' USING ERRCODE='PT409'; END IF;
  END IF;
  UPDATE public.properties SET status=next_status,
    published_at=CASE WHEN next_status='published' THEN coalesce(p.published_at,now()) ELSE p.published_at END,
    submitted_at=CASE WHEN next_status='pending_review' THEN now() ELSE p.submitted_at END,
    moderation_notes=CASE WHEN moderation THEN left(notes,2000) ELSE p.moderation_notes END
  WHERE id=listing_id RETURNING * INTO p;
  INSERT INTO public.listing_status_history(property_id,actor_id,previous_status,status) VALUES(p.id,actor,previous,next_status);
  INSERT INTO public.property_versions(property_id,actor_id,version_number,change_reason,snapshot)
    SELECT p.id,actor,coalesce(max(v.version_number),0)+1,'Status changed',public.bhoomi_listing(p,true)
    FROM public.property_versions v WHERE v.property_id=p.id;
  RETURN public.bhoomi_listing(p,true);
END $$;

-- Lightweight duplicate warning for authenticated listers (returns public summary only).
CREATE OR REPLACE FUNCTION public.bhoomi_lister_duplicate_check(
  p_title text,
  p_locality text,
  p_category text,
  p_lat numeric,
  p_lng numeric
) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE actor uuid := public.bhoomi_member();
BEGIN
  IF actor IS NULL THEN RAISE insufficient_privilege; END IF;
  RETURN coalesce((
    SELECT jsonb_agg(row_to_json(m)) FROM (
      SELECT p.id, p.title, p.status, l.city, l.locality
      FROM public.properties p
      JOIN public.property_locations l ON l.property_id = p.id
      WHERE p.status IN ('draft','pending_review','published','paused')
        AND p.property_category::text = p_category
        AND (
          lower(l.locality) = lower(btrim(p_locality))
          AND (
            strpos(lower(p.title), lower(btrim(p_title))) > 0
            OR strpos(lower(btrim(p_title)), lower(p.title)) > 0
            OR (l.geom IS NOT NULL AND ST_DWithin(l.geom, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography, 300))
          )
        )
      ORDER BY p.created_at DESC
      LIMIT 3
    ) m
  ), '[]'::jsonb);
END $$;

REVOKE ALL ON FUNCTION public.bhoomi_lister_duplicate_check(text,text,text,numeric,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_lister_duplicate_check(text,text,text,numeric,numeric) TO authenticated;

COMMIT;
