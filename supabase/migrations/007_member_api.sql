BEGIN;

CREATE FUNCTION public.bhoomi_owns_listing(listing_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT FROM public.properties WHERE id=listing_id AND lister_id=public.bhoomi_member())
$$;
DROP POLICY own_listing_status_history ON public.listing_status_history;
CREATE POLICY own_listing_status_history ON public.listing_status_history FOR SELECT TO authenticated
  USING(public.bhoomi_owns_listing(property_id) OR public.bhoomi_staff());

CREATE FUNCTION public.bhoomi_contact(contact_name text, contact_phone text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('contact',10);
BEGIN
  IF length(btrim(contact_name)) NOT BETWEEN 1 AND 120 OR
    (contact_phone IS NOT NULL AND contact_phone !~ '^\+[1-9][0-9]{7,14}$') THEN
    RAISE EXCEPTION 'Invalid contact information' USING ERRCODE='22023';
  END IF;
  UPDATE public.profiles SET full_name=btrim(contact_name),phone=contact_phone,phone_verified=false WHERE id=actor;
  RETURN public.bhoomi_profile();
END $$;

CREATE FUNCTION public.bhoomi_inquire(listing_id uuid, body text, visit_date date DEFAULT NULL, share_phone text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('message',12); p public.properties; c uuid; m uuid; sender text;
BEGIN
  IF (visit_date IS NOT NULL AND (visit_date<current_date OR visit_date>current_date+365))
    OR (share_phone IS NOT NULL AND share_phone !~ '^\+[1-9][0-9]{7,14}$') THEN
    RAISE EXCEPTION 'Invalid inquiry' USING ERRCODE='22023';
  END IF;
  SELECT * INTO p FROM public.properties WHERE id=listing_id AND public.bhoomi_visible(properties);
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF p.lister_id=actor THEN RAISE EXCEPTION 'Cannot inquire on your own listing' USING ERRCODE='PT409'; END IF;
  SELECT full_name INTO sender FROM public.profiles WHERE id=actor;
  INSERT INTO public.conversations AS existing (property_id,customer_id,lister_id) VALUES(p.id,actor,p.lister_id)
    ON CONFLICT (property_id,customer_id) DO UPDATE SET property_id=excluded.property_id RETURNING id INTO c;
  INSERT INTO public.messages(conversation_id,sender_id,body) VALUES(c,actor,btrim(body)) RETURNING id INTO m;
  IF visit_date IS NOT NULL THEN
    INSERT INTO public.visit_requests(conversation_id,requested_by,proposed_date)
    VALUES(c,actor,visit_date) ON CONFLICT (conversation_id,proposed_date) DO NOTHING;
  END IF;
  INSERT INTO public.inquiries(property_id,sender_id,sender_name,sender_email,sender_phone,message,scheduled_date)
    VALUES(p.id,actor,sender,'',coalesce(share_phone,''),btrim(body),visit_date);
  INSERT INTO public.notifications(user_id,kind,payload)
    VALUES(p.lister_id,'inquiry',jsonb_build_object('conversation_id',c,'property_id',p.id));
  RETURN jsonb_build_object('conversation_id',c,'message_id',m);
END $$;

CREATE FUNCTION public.bhoomi_inquiries() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_member();
BEGIN
  IF actor IS NULL THEN RAISE insufficient_privilege; END IF;
  RETURN coalesce((SELECT jsonb_agg(row_data ORDER BY created_at DESC) FROM (
    SELECT (to_jsonb(i)-'sender_email')||jsonb_build_object('property',jsonb_build_object(
      'id',p.id,'title',p.title,'price',p.price,'transaction_type',p.transaction_type),
      'conversation_id',c.id) AS row_data,i.created_at
    FROM public.inquiries i JOIN public.properties p ON p.id=i.property_id
    LEFT JOIN public.conversations c ON c.property_id=p.id AND c.customer_id=i.sender_id
    WHERE p.lister_id=actor ORDER BY i.created_at DESC LIMIT 100
  ) rows),'[]'::jsonb);
END $$;

CREATE FUNCTION public.bhoomi_send_message(thread_id uuid, body text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('message',12); c public.conversations; m public.messages;
BEGIN
  SELECT * INTO c FROM public.conversations WHERE id=thread_id AND actor IN (customer_id,lister_id);
  IF NOT FOUND THEN RETURN NULL; END IF;
  INSERT INTO public.messages(conversation_id,sender_id,body) VALUES(c.id,actor,btrim(body)) RETURNING * INTO m;
  INSERT INTO public.notifications(user_id,kind,payload)
    VALUES(CASE WHEN c.customer_id=actor THEN c.lister_id ELSE c.customer_id END,'message',jsonb_build_object('conversation_id',c.id));
  RETURN to_jsonb(m);
END $$;

CREATE FUNCTION public.bhoomi_mark_notification(notification_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_member();
BEGIN
  IF actor IS NULL THEN RAISE insufficient_privilege; END IF;
  UPDATE public.notifications SET read_at=coalesce(read_at,now()) WHERE id=notification_id AND user_id=actor;
  RETURN FOUND;
END $$;

CREATE FUNCTION public.bhoomi_report(listing_id uuid, reason_text text, detail_text text DEFAULT '') RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('report',4); report_id uuid;
BEGIN
  IF length(btrim(reason_text)) NOT BETWEEN 1 AND 160 OR length(detail_text)>2000 THEN
    RAISE EXCEPTION 'Invalid report' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS(SELECT FROM public.properties p WHERE p.id=listing_id AND public.bhoomi_visible(p)) THEN RETURN NULL; END IF;
  INSERT INTO public.reports(property_id,reporter_id,reason,details)
    VALUES(listing_id,actor,btrim(reason_text),detail_text) RETURNING id INTO report_id;
  RETURN report_id;
END $$;

CREATE FUNCTION public.bhoomi_admin_data(dataset text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT public.bhoomi_staff() THEN RAISE insufficient_privilege; END IF;
  CASE dataset
  WHEN 'users' THEN
    RETURN coalesce((SELECT jsonb_agg(to_jsonb(p)-'phone'-'phone_verified') FROM
      (SELECT * FROM public.profiles ORDER BY created_at DESC LIMIT 100) p),'[]');
  WHEN 'audit' THEN
    RETURN coalesce((SELECT jsonb_agg((to_jsonb(a)-'ip_address')||jsonb_build_object('actor_name',p.full_name))
      FROM (SELECT * FROM public.admin_audit_logs ORDER BY created_at DESC LIMIT 100) a
      LEFT JOIN public.profiles p ON p.id=a.actor_id),'[]');
  WHEN 'reports' THEN
    RETURN coalesce((SELECT jsonb_agg(to_jsonb(r)||jsonb_build_object('property',jsonb_build_object('id',p.id,'title',p.title)))
      FROM (SELECT * FROM public.reports ORDER BY created_at DESC LIMIT 100) r
      JOIN public.properties p ON p.id=r.property_id),'[]');
  ELSE RAISE EXCEPTION 'Invalid data set' USING ERRCODE='22023';
  END CASE;
END $$;

CREATE FUNCTION public.bhoomi_suspend(target_id uuid, suspended boolean, reason_text text DEFAULT '') RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('suspension',8);
BEGIN
  IF NOT EXISTS(SELECT FROM public.profiles WHERE id=actor AND role='admin') OR actor=target_id THEN
    RAISE insufficient_privilege;
  END IF;
  UPDATE public.profiles SET is_suspended=suspended,suspension_reason=CASE WHEN suspended THEN left(reason_text,2000) END
    WHERE id=target_id AND role NOT IN ('admin','moderator');
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.admin_audit_logs(actor_id,action,entity_type,entity_id,details)
    VALUES(actor,'account_suspension','profile',target_id,jsonb_build_object('suspended',suspended));
  RETURN true;
END $$;

CREATE FUNCTION public.bhoomi_duplicates(latitude numeric,longitude numeric,asking_price numeric,exclude_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,extensions AS $$
BEGIN
  IF NOT public.bhoomi_staff() THEN RAISE insufficient_privilege; END IF;
  RETURN coalesce((SELECT jsonb_agg(public.bhoomi_listing(p,true)||jsonb_build_object('distance_meters',m.distance)
    ORDER BY m.distance) FROM (
      SELECT l.property_id,ST_Distance(l.geom,ST_SetSRID(ST_MakePoint($2,$1),4326)::geography) AS distance
      FROM public.property_locations l JOIN public.properties p ON p.id=l.property_id
      WHERE p.id IS DISTINCT FROM exclude_id AND p.status IN ('published','pending_review')
        AND abs(p.price-asking_price)<=asking_price*0.15
        AND ST_DWithin(l.geom,ST_SetSRID(ST_MakePoint($2,$1),4326)::geography,100)
      ORDER BY distance LIMIT 5
    ) m JOIN public.properties p ON p.id=m.property_id),'[]');
END $$;
-- Prevent callers from using SELECT policies as an unvalidated favorite write path.
REVOKE INSERT(property_id) ON public.favorites FROM authenticated;
CREATE FUNCTION public.bhoomi_favorite(listing_id uuid, saved boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('favorite',40);
BEGIN
  IF NOT saved THEN DELETE FROM public.favorites WHERE property_id=listing_id AND user_id=actor; RETURN true; END IF;
  IF NOT EXISTS(SELECT FROM public.properties p WHERE p.id=listing_id AND public.bhoomi_visible(p)) THEN RETURN false; END IF;
  INSERT INTO public.favorites(property_id,user_id) VALUES(listing_id,actor) ON CONFLICT DO NOTHING;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.bhoomi_owns_listing(uuid),public.bhoomi_contact(text,text),public.bhoomi_inquire(uuid,text,date,text),
  public.bhoomi_inquiries(),public.bhoomi_send_message(uuid,text),public.bhoomi_mark_notification(uuid),
  public.bhoomi_report(uuid,text,text),public.bhoomi_admin_data(text),public.bhoomi_suspend(uuid,boolean,text),
  public.bhoomi_duplicates(numeric,numeric,numeric,uuid),public.bhoomi_favorite(uuid,boolean)
FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_owns_listing(uuid),public.bhoomi_contact(text,text),public.bhoomi_inquire(uuid,text,date,text),
  public.bhoomi_inquiries(),public.bhoomi_send_message(uuid,text),public.bhoomi_mark_notification(uuid),
  public.bhoomi_report(uuid,text,text),public.bhoomi_admin_data(text),public.bhoomi_suspend(uuid,boolean,text),
  public.bhoomi_duplicates(numeric,numeric,numeric,uuid),public.bhoomi_favorite(uuid,boolean)
TO authenticated;
COMMIT;
