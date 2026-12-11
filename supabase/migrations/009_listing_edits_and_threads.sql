BEGIN;

CREATE FUNCTION public.bhoomi_edit_listing(listing_id uuid, new_title text, new_description text, new_price numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('listing_edit',12); p public.properties; prior public.listing_status;
BEGIN
  IF coalesce(length(btrim(new_title)),0) NOT BETWEEN 1 AND 160 OR
    coalesce(length(btrim(new_description)),0) NOT BETWEEN 1 AND 6000 OR new_price IS NULL OR
    new_price<0 OR new_price>9999999999 THEN RAISE invalid_parameter_value; END IF;
  SELECT * INTO p FROM public.properties WHERE id=listing_id AND lister_id=actor FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF p.status IN ('sold','rented','archived') THEN RAISE EXCEPTION 'Listing is closed' USING ERRCODE='PT409'; END IF;
  prior:=p.status;
  UPDATE public.properties SET title=btrim(new_title),description=btrim(new_description),price=new_price,
    status=CASE WHEN prior IN ('published','paused') THEN 'pending_review'::public.listing_status ELSE prior END,
    submitted_at=CASE WHEN prior IN ('published','paused') THEN now() ELSE submitted_at END
  WHERE id=listing_id RETURNING * INTO p;
  IF prior IS DISTINCT FROM p.status THEN
    INSERT INTO public.listing_status_history(property_id,actor_id,previous_status,status) VALUES(p.id,actor,prior,p.status);
  END IF;
  INSERT INTO public.property_versions(property_id,actor_id,version_number,change_reason,snapshot)
    SELECT p.id,actor,coalesce(max(v.version_number),0)+1,'Details edited',public.bhoomi_listing(p,true)
    FROM public.property_versions v WHERE v.property_id=p.id;
  RETURN public.bhoomi_listing(p,true);
END $$;

CREATE FUNCTION public.bhoomi_threads() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_member();
BEGIN
  IF actor IS NULL THEN RAISE insufficient_privilege; END IF;
  RETURN coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY created_at DESC) FROM (
    SELECT c.id,c.property_id,c.created_at,p.title AS property_title
    FROM public.conversations c JOIN public.properties p ON p.id=c.property_id
    WHERE actor IN(c.customer_id,c.lister_id) ORDER BY c.created_at DESC LIMIT 100
  ) r),'[]'::jsonb);
END $$;

CREATE FUNCTION public.bhoomi_visit_status(request_id uuid, next_status text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('visit_status',15);
BEGIN
  IF next_status NOT IN ('accepted','declined','cancelled') THEN RAISE invalid_parameter_value; END IF;
  UPDATE public.visit_requests r SET status=next_status FROM public.conversations c
  WHERE r.id=request_id AND c.id=r.conversation_id AND r.status='pending'
    AND ((next_status='cancelled' AND r.requested_by=actor)
      OR (next_status IN ('accepted','declined') AND c.lister_id=actor AND r.requested_by<>actor));
  RETURN FOUND;
END $$;

REVOKE ALL ON FUNCTION public.bhoomi_edit_listing(uuid,text,text,numeric),public.bhoomi_threads(),public.bhoomi_visit_status(uuid,text)
FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_edit_listing(uuid,text,text,numeric),public.bhoomi_threads(),public.bhoomi_visit_status(uuid,text) TO authenticated;
COMMIT;
