BEGIN;
ALTER FUNCTION public.set_property_location_geom() SET search_path = pg_catalog, extensions, public;

ALTER TABLE public.property_images ADD COLUMN storage_path text;
CREATE UNIQUE INDEX property_image_object ON public.property_images(storage_path) WHERE storage_path IS NOT NULL;
CREATE INDEX properties_public_feed ON public.properties(created_at DESC,id) WHERE status='published';
CREATE UNIQUE INDEX property_version_per_listing ON public.property_versions(property_id,version_number);

CREATE FUNCTION public.bhoomi_visible(p public.properties) RETURNS boolean
LANGUAGE sql STABLE SET search_path='' AS $$
  SELECT p.status='published' AND (p.expires_at IS NULL OR p.expires_at>now())
$$;

CREATE FUNCTION public.bhoomi_listing(p public.properties, private_fields boolean DEFAULT false) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT (CASE WHEN private_fields THEN to_jsonb(p) ELSE to_jsonb(p)-'moderation_notes'-'lister_id' END)
    || jsonb_build_object(
      'location', (SELECT CASE WHEN private_fields THEN to_jsonb(l)-'geom' ELSE jsonb_build_object(
        'state',l.state,'city',l.city,'locality',l.locality,'pin_code',l.pin_code,
        'hide_exact_address',true,'latitude',round(l.latitude,2),'longitude',round(l.longitude,2),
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

CREATE FUNCTION public.bhoomi_search(filters jsonb DEFAULT '{}', page_number integer DEFAULT 1, page_size integer DEFAULT 24)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  WITH matches AS (
    SELECT p.* FROM public.properties p JOIN public.property_locations l ON l.property_id=p.id
    JOIN public.property_attributes a ON a.property_id=p.id
    WHERE public.bhoomi_visible(p)
      AND (filters->>'city' IS NULL OR lower(l.city)=lower(filters->>'city'))
      AND (filters->>'state' IS NULL OR lower(l.state)=lower(filters->>'state'))
      AND (filters->>'locality' IS NULL OR lower(l.locality)=lower(filters->>'locality'))
      AND (filters->>'query' IS NULL OR strpos(lower(concat_ws(' ',p.title,p.description,l.city,l.locality,l.pin_code)),lower(filters->>'query'))>0)
      AND (filters->>'type' IS NULL OR p.transaction_type::text=filters->>'type')
      AND (filters->>'category' IS NULL OR p.property_category::text=filters->>'category')
      AND (filters->>'minPrice' IS NULL OR p.price>=(filters->>'minPrice')::numeric)
      AND (filters->>'maxPrice' IS NULL OR p.price<=(filters->>'maxPrice')::numeric)
      AND (filters->>'verified' IS DISTINCT FROM 'true' OR p.is_verified)
      AND (filters->>'bedrooms' IS NULL OR a.bedrooms::text=ANY(string_to_array(filters->>'bedrooms',',')))
      AND (filters->>'furnishing' IS NULL OR a.furnishing_status::text=ANY(string_to_array(filters->>'furnishing',',')))
      AND (filters->>'sellerType' IS NULL OR p.seller_type::text=ANY(string_to_array(filters->>'sellerType',',')))
      AND (filters->>'north' IS NULL OR round(l.latitude,2) BETWEEN (filters->>'south')::numeric AND (filters->>'north')::numeric
        AND round(l.longitude,2) BETWEEN (filters->>'west')::numeric AND (filters->>'east')::numeric)
  ), results AS (
    SELECT p.* FROM matches p
    ORDER BY CASE WHEN filters->>'sort'='price_asc' THEN p.price END,
      CASE WHEN filters->>'sort'='price_desc' THEN p.price END DESC, p.created_at DESC,p.id
    LIMIT greatest(1,least(page_size,100)) OFFSET (greatest(1,least(page_number,10000))-1)*greatest(1,least(page_size,100))
  )
  SELECT jsonb_build_object('data',coalesce((SELECT jsonb_agg(public.bhoomi_listing(p)) FROM
    (SELECT (r.*)::public.properties AS p FROM results r) s),'[]'::jsonb),'total',(SELECT count(*) FROM matches))
$$;

CREATE FUNCTION public.bhoomi_listing_detail(listing_key text, include_history boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE p public.properties; actor uuid:=public.bhoomi_member(); can_manage boolean;
BEGIN
  SELECT * INTO p FROM public.properties WHERE id::text=listing_key OR slug=listing_key LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  can_manage:=coalesce(actor=p.lister_id,false) OR public.bhoomi_staff();
  IF NOT can_manage AND NOT coalesce(public.bhoomi_visible(p),false) THEN RETURN NULL; END IF;
  IF actor IS NOT NULL AND actor<>p.lister_id AND public.bhoomi_visible(p) THEN
    INSERT INTO public.property_views(property_id,viewer_id) VALUES(p.id,actor) ON CONFLICT DO NOTHING;
    IF FOUND THEN UPDATE public.properties SET views_count=coalesce(views_count,0)+1 WHERE id=p.id; END IF;
  END IF;
  RETURN jsonb_build_object('data',public.bhoomi_listing(p,can_manage AND include_history),'versions',
    CASE WHEN include_history AND can_manage THEN
      (SELECT coalesce(jsonb_agg(to_jsonb(v) ORDER BY v.version_number DESC),'[]') FROM public.property_versions v WHERE v.property_id=p.id)
    ELSE '[]'::jsonb END);
END $$;

CREATE FUNCTION public.bhoomi_managed_listings(queue boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_member();
BEGIN
  IF actor IS NULL OR (queue AND NOT public.bhoomi_staff()) THEN RAISE insufficient_privilege; END IF;
  RETURN coalesce((SELECT jsonb_agg(public.bhoomi_listing(p,true) ORDER BY listed.created_at DESC) FROM
    (SELECT q AS p,q.created_at FROM public.properties q
    WHERE (queue AND q.status='pending_review') OR (NOT queue AND q.lister_id=actor)
    ORDER BY q.created_at DESC LIMIT 100) listed),'[]'::jsonb);
END $$;

CREATE FUNCTION public.bhoomi_write_listing(payload jsonb) RETURNS jsonb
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
    round((l->>'longitude')::numeric,2),true);
  INSERT INTO public.property_attributes(property_id,bedrooms,bathrooms,balconies,carpet_area,super_built_up_area,area_unit,
    furnishing_status,floor_number,total_floors,facing,age_of_property,rera_id,amenities,measurement_type,regional_convention)
  VALUES(p.id,(a->>'bedrooms')::int,(a->>'bathrooms')::int,(a->>'balconies')::int,(a->>'carpet_area')::numeric,
    (a->>'super_built_up_area')::numeric,coalesce(a->>'area_unit','sq_ft'),
    coalesce((a->>'furnishing_status')::public.furnishing_status,'unfurnished'),(a->>'floor_number')::int,
    (a->>'total_floors')::int,left(a->>'facing',20),left(a->>'age_of_property',50),left(a->>'rera_id',80),
    ARRAY(SELECT left(x,80) FROM jsonb_array_elements_text(coalesce(a->'amenities','[]')) x LIMIT 40),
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

CREATE FUNCTION public.bhoomi_change_status(listing_id uuid, next_status public.listing_status, notes text DEFAULT '', moderation boolean DEFAULT false)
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
    IF NOT coalesce((p.status IN ('draft','changes_requested','rejected') AND next_status='pending_review')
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

CREATE FUNCTION public.bhoomi_image_path(image_id uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT i.storage_path FROM public.property_images i JOIN public.properties p ON p.id=i.property_id
  WHERE i.id=image_id AND (public.bhoomi_visible(p) OR p.lister_id=public.bhoomi_member() OR public.bhoomi_staff())
$$;

CREATE FUNCTION public.bhoomi_image_read(object_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS(SELECT FROM public.property_images i JOIN public.properties p ON p.id=i.property_id
    WHERE i.storage_path=object_name AND public.bhoomi_visible(p))
    OR split_part(object_name,'/',1)=public.bhoomi_member()::text OR public.bhoomi_staff()
$$;

INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('property-images','property-images',false,5242880,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
CREATE POLICY bhoomi_property_image_read ON storage.objects FOR SELECT TO anon,authenticated
  USING(bucket_id='property-images' AND public.bhoomi_image_read(name));
CREATE POLICY bhoomi_property_image_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK(bucket_id='property-images' AND split_part(name,'/',1)=public.bhoomi_member()::text
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$');

CREATE POLICY own_listing_status_history ON public.listing_status_history FOR SELECT TO authenticated
  USING(public.bhoomi_listing_detail(property_id::text,true)->'data'->>'lister_id'=public.bhoomi_member()::text OR public.bhoomi_staff());

REVOKE ALL ON FUNCTION public.bhoomi_profile(), public.bhoomi_visible(public.properties),
  public.bhoomi_listing(public.properties,boolean), public.bhoomi_search(jsonb,integer,integer),
  public.bhoomi_listing_detail(text,boolean), public.bhoomi_managed_listings(boolean), public.bhoomi_write_listing(jsonb),
  public.bhoomi_change_status(uuid,public.listing_status,text,boolean), public.bhoomi_image_path(uuid), public.bhoomi_image_read(text)
FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_profile(), public.bhoomi_managed_listings(boolean),public.bhoomi_write_listing(jsonb),
  public.bhoomi_change_status(uuid,public.listing_status,text,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_search(jsonb,integer,integer),public.bhoomi_listing_detail(text,boolean),
  public.bhoomi_image_path(uuid),public.bhoomi_image_read(text) TO anon,authenticated;
COMMIT;
