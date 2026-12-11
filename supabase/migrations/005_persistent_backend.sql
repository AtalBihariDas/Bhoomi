BEGIN;

-- Reuse the existing listing, location, attributes, media and audit data.
ALTER TABLE public.property_media RENAME TO property_images;
ALTER TABLE public.audit_logs RENAME TO admin_audit_logs;
ALTER TABLE public.properties ADD COLUMN subtype text,
  ADD COLUMN rental_frequency text CHECK (rental_frequency IN ('day','week','month','year')),
  ADD COLUMN expires_at timestamptz;
ALTER TABLE public.properties ADD CONSTRAINT valid_listing_amounts
  CHECK (price >= 0 AND maintenance_charge >= 0 AND security_deposit >= 0) NOT VALID;
ALTER TABLE public.property_locations ADD CONSTRAINT valid_listing_coordinates
  CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180) NOT VALID;
ALTER TABLE public.property_attributes ADD COLUMN measurement_type text NOT NULL DEFAULT 'carpet'
  CHECK (measurement_type IN ('carpet','built_up','super_built_up','land')),
  ADD COLUMN regional_convention text NOT NULL DEFAULT 'standard'
  CHECK (regional_convention IN ('standard','marla_225','marla_272_25')),
  ADD COLUMN normalized_area_sqm numeric GENERATED ALWAYS AS (
    carpet_area * CASE area_unit
      WHEN 'sq_ft' THEN 0.09290304 WHEN 'sq_yard' THEN 0.83612736
      WHEN 'guntha' THEN 101.17141056 WHEN 'acre' THEN 4046.8564224
      WHEN 'marla' THEN CASE regional_convention WHEN 'marla_225' THEN 20.903184 ELSE 25.29285264 END
    END
  ) STORED;
ALTER TABLE public.property_attributes ADD CONSTRAINT valid_listing_area
  CHECK (carpet_area > 0 AND area_unit IN ('sq_ft','sq_yard','guntha','acre','marla')
    AND bedrooms >= 0 AND bathrooms >= 0) NOT VALID;

-- Remove prototype grants and policies, including public reads of private fields.
DO $$
DECLARE t text; pol record;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','agencies','agent_profiles','property_projects','properties',
    'property_locations','property_attributes','property_images','property_versions','inquiries','favorites',
    'contact_verifications','verification_records','listing_reviews','reports','admin_audit_logs','system_settings']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated',t);
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I',pol.policyname,t);
    END LOOP;
  END LOOP;
END $$;

REVOKE EXECUTE ON FUNCTION public.is_staff_or_admin() FROM PUBLIC, anon, authenticated;
DO $$
DECLARE f regprocedure;
BEGIN
  FOR f IN SELECT oid::regprocedure FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace AND proname = 'find_potential_duplicates'
  LOOP EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', f); END LOOP;
END $$;

CREATE TABLE public.allowed_users (
  email text PRIMARY KEY CHECK (email = lower(btrim(email))), created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.allowed_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.allowed_users FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.bhoomi_create_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NEW.email IS NOT NULL THEN
    INSERT INTO public.profiles(id,email,full_name)
    VALUES(NEW.id, lower(NEW.email), left(coalesce(nullif(NEW.raw_user_meta_data->>'full_name',''), split_part(NEW.email,'@',1)),120))
    ON CONFLICT (id) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.bhoomi_create_profile() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER bhoomi_auth_profile AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.bhoomi_create_profile();
INSERT INTO public.profiles(id,email,full_name)
  SELECT id,lower(email),left(split_part(email,'@',1),120) FROM auth.users WHERE email IS NOT NULL
  ON CONFLICT (id) DO NOTHING;

CREATE FUNCTION public.bhoomi_member() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT p.id FROM public.profiles p JOIN auth.users u ON u.id=p.id
  WHERE p.id=auth.uid() AND NOT coalesce(p.is_suspended,false) AND u.email_confirmed_at IS NOT NULL
  AND (
    NOT EXISTS (SELECT FROM public.system_settings s WHERE s.key='restrict_registration' AND s.value='true'::jsonb)
    OR EXISTS (SELECT FROM public.allowed_users a WHERE a.email=lower(u.email))
  )
$$;
REVOKE EXECUTE ON FUNCTION public.bhoomi_member() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bhoomi_member() TO authenticated;

CREATE FUNCTION public.bhoomi_profile() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT to_jsonb(p) - 'phone_verified' - 'suspension_reason'
  FROM public.profiles p WHERE p.id=public.bhoomi_member()
$$;

CREATE FUNCTION public.bhoomi_staff() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS (SELECT FROM public.profiles p WHERE p.id=public.bhoomi_member() AND p.role IN ('admin','moderator'))
$$;
REVOKE EXECUTE ON FUNCTION public.bhoomi_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bhoomi_staff() TO authenticated;

CREATE TABLE public.saved_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100), filters jsonb NOT NULL CHECK (jsonb_typeof(filters)='object' AND octet_length(filters::text)<=4096),
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,name)
);
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), property_id uuid NOT NULL REFERENCES public.properties ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE, lister_id uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), CHECK(customer_id<>lister_id), UNIQUE(property_id,customer_id)
);
CREATE INDEX conversations_lister ON public.conversations(lister_id,created_at DESC);
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid NOT NULL REFERENCES public.conversations ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE, body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_conversation ON public.messages(conversation_id,created_at,id);
CREATE TABLE public.visit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid NOT NULL REFERENCES public.conversations ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE, proposed_date date NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(conversation_id,proposed_date)
);
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  kind text NOT NULL, payload jsonb NOT NULL DEFAULT '{}', read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user ON public.notifications(user_id,created_at DESC);
CREATE TABLE public.property_views (
  property_id uuid NOT NULL REFERENCES public.properties ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE, viewed_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(property_id,viewer_id,viewed_on)
);
CREATE TABLE public.listing_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), property_id uuid NOT NULL REFERENCES public.properties ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles ON DELETE SET NULL, previous_status public.listing_status,
  status public.listing_status NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX listing_status_property ON public.listing_status_history(property_id,created_at DESC);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['saved_searches','conversations','messages','visit_requests','notifications','property_views','listing_status_history'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated',t);
  END LOOP;
END $$;
GRANT SELECT, DELETE ON public.saved_searches, public.favorites TO authenticated;
GRANT INSERT(name,filters) ON public.saved_searches TO authenticated;
ALTER TABLE public.favorites ALTER COLUMN user_id SET DEFAULT auth.uid();
GRANT INSERT(property_id) ON public.favorites TO authenticated;
GRANT SELECT ON public.conversations, public.messages, public.visit_requests, public.notifications, public.listing_status_history TO authenticated;
CREATE POLICY own_saved_searches ON public.saved_searches FOR ALL TO authenticated USING(user_id=public.bhoomi_member()) WITH CHECK(user_id=public.bhoomi_member());
CREATE POLICY own_favorites ON public.favorites FOR ALL TO authenticated USING(user_id=public.bhoomi_member()) WITH CHECK(user_id=public.bhoomi_member());
CREATE POLICY conversation_participants ON public.conversations FOR SELECT TO authenticated USING(public.bhoomi_member() IN (customer_id,lister_id));
CREATE POLICY message_participants ON public.messages FOR SELECT TO authenticated USING(EXISTS(SELECT FROM public.conversations c WHERE c.id=conversation_id));
CREATE POLICY visit_participants ON public.visit_requests FOR SELECT TO authenticated USING(EXISTS(SELECT FROM public.conversations c WHERE c.id=conversation_id));
CREATE POLICY own_notifications ON public.notifications FOR SELECT TO authenticated USING(user_id=public.bhoomi_member());

CREATE TABLE public.bhoomi_rate_limits (
  actor_id uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  action text NOT NULL, window_start timestamptz NOT NULL, attempts integer NOT NULL,
  PRIMARY KEY(actor_id,action)
);
ALTER TABLE public.bhoomi_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bhoomi_rate_limits FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.bhoomi_limit(operation text, maximum integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_member(); n integer;
BEGIN
  IF actor IS NULL THEN RAISE insufficient_privilege; END IF;
  INSERT INTO public.bhoomi_rate_limits AS r VALUES(actor,operation,clock_timestamp(),1)
  ON CONFLICT (actor_id,action) DO UPDATE
    SET attempts=CASE WHEN r.window_start < clock_timestamp()-interval '1 minute' THEN 1 ELSE r.attempts+1 END,
    window_start=CASE WHEN r.window_start < clock_timestamp()-interval '1 minute' THEN clock_timestamp() ELSE r.window_start END
  RETURNING attempts INTO n;
  IF n>maximum THEN RAISE EXCEPTION 'Rate limit reached' USING ERRCODE='PT429'; END IF;
  RETURN actor;
END $$;
REVOKE EXECUTE ON FUNCTION public.bhoomi_limit(text,integer) FROM PUBLIC, anon, authenticated;

COMMIT;
