-- Optional development seed. Run with psql against a disposable development
-- project after signing in with a dedicated test account:
-- psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -v owner_email='your-dev-account@example.com' -f supabase/seed.sql
-- Creates one non-public draft. Does not create login credentials or admin roles.
BEGIN;
SELECT set_config('bhoomi.seed_email', :'owner_email', true);
DO $$
DECLARE owner_id uuid;
BEGIN
  SELECT id INTO STRICT owner_id FROM auth.users WHERE lower(email)=lower(current_setting('bhoomi.seed_email')) AND email_confirmed_at IS NOT NULL;
  PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
  IF NOT EXISTS (SELECT FROM public.properties WHERE lister_id=owner_id AND title='[DEVELOPMENT SAMPLE] Pune apartment') THEN
    PERFORM public.bhoomi_write_listing('{
      "title":"[DEVELOPMENT SAMPLE] Pune apartment","description":"Fictional draft for testing Bhoomi. Do not publish.",
      "transaction_type":"rent","property_category":"apartment","seller_type":"owner","price":20000,"status":"draft",
      "location":{"state":"Maharashtra","city":"Pune","locality":"Aundh","pin_code":"411007","latitude":18.56,"longitude":73.82},
      "attributes":{"bedrooms":2,"bathrooms":1,"carpet_area":850,"area_unit":"sq_ft"}
    }');
  END IF;
END $$;
COMMIT;
