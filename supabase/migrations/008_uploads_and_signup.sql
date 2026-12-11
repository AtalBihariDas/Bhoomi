BEGIN;
CREATE TABLE public.property_image_uploads (
  path text PRIMARY KEY, owner_id uuid NOT NULL REFERENCES public.profiles ON DELETE CASCADE,
  expires_at timestamptz NOT NULL DEFAULT now()+interval '5 minutes'
);
ALTER TABLE public.property_image_uploads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.property_image_uploads FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.bhoomi_upload_path(extension text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.bhoomi_limit('image_upload',8); path text;
BEGIN
  IF extension NOT IN ('jpg','png','webp') THEN RAISE invalid_parameter_value; END IF;
  DELETE FROM public.property_image_uploads WHERE expires_at<now() AND owner_id=actor;
  path:=actor::text||'/'||gen_random_uuid()::text||'.'||extension;
  INSERT INTO public.property_image_uploads(path,owner_id) VALUES(path,actor);
  RETURN path;
END $$;
CREATE FUNCTION public.bhoomi_upload_reserved(object_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS(SELECT FROM public.property_image_uploads
    WHERE path=object_name AND owner_id=public.bhoomi_member() AND expires_at>now())
$$;
DROP POLICY bhoomi_property_image_insert ON storage.objects;
CREATE POLICY bhoomi_property_image_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK(bucket_id='property-images' AND public.bhoomi_upload_reserved(name));
REVOKE ALL ON FUNCTION public.bhoomi_upload_path(text),public.bhoomi_upload_reserved(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_upload_path(text),public.bhoomi_upload_reserved(text) TO authenticated;

-- Enable this function as the Before User Created Auth hook for restricted signup.
CREATE FUNCTION public.bhoomi_before_signup(event jsonb) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT CASE WHEN
    EXISTS(SELECT FROM public.system_settings WHERE key='restrict_registration' AND value='true'::jsonb)
    AND NOT EXISTS(SELECT FROM public.allowed_users WHERE email=lower(event->'user'->>'email'))
  THEN '{"error":{"http_code":403,"message":"This email is not approved for Bhoomi."}}'::jsonb ELSE '{}'::jsonb END
$$;
REVOKE ALL ON FUNCTION public.bhoomi_before_signup(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bhoomi_before_signup(jsonb) TO supabase_auth_admin;
COMMIT;
