BEGIN;

INSERT INTO auth.users (id,email,email_confirmed_at,raw_user_meta_data) VALUES
 ('a0000000-0000-4000-8000-000000000001','owner-test@example.invalid',now(),'{"full_name":"Test Owner","role":"admin"}'),
 ('a0000000-0000-4000-8000-000000000002','customer-test@example.invalid',now(),'{}'),
 ('a0000000-0000-4000-8000-000000000003','admin-test@example.invalid',now(),'{}'),
 ('a0000000-0000-4000-8000-000000000004','other-test@example.invalid',now(),'{}'),
 ('a0000000-0000-4000-8000-000000000005','moderator-test@example.invalid',now(),'{}');
UPDATE public.profiles SET role='admin' WHERE id='a0000000-0000-4000-8000-000000000003';
UPDATE public.profiles SET role='moderator' WHERE id='a0000000-0000-4000-8000-000000000005';
DO $$ BEGIN
  IF (SELECT role FROM public.profiles WHERE id='a0000000-0000-4000-8000-000000000001') <> 'registered' THEN
    RAISE EXCEPTION 'Auth metadata granted privileges';
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000001',true);
SELECT set_config('bhoomi.test_listing',public.bhoomi_write_listing('{
 "title":"SQL test home","description":"Fictional SQL integration test.","status":"pending_review","transaction_type":"buy",
 "property_category":"apartment","seller_type":"owner","price":100000,
 "location":{"state":"Maharashtra","city":"Pune","locality":"Aundh","pin_code":"411007","latitude":18.56712,"longitude":73.81001,"address_line":"PRIVATE ADDRESS"},
 "attributes":{"carpet_area":900,"area_unit":"sq_ft"}
}'::jsonb)->>'id',true);

SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$ BEGIN
  IF public.bhoomi_listing_detail(current_setting('bhoomi.test_listing')) IS NOT NULL THEN
    RAISE EXCEPTION 'Pending listing publicly visible';
  END IF;
  BEGIN
    PERFORM address_line FROM public.property_locations LIMIT 1;
    RAISE EXCEPTION 'Anonymous private address read';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000001',true);
DO $$ BEGIN
  BEGIN
    PERFORM public.bhoomi_change_status(current_setting('bhoomi.test_listing')::uuid,'published','',true);
    RAISE EXCEPTION 'Member approved own listing';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000005',true);
DO $$ BEGIN
  BEGIN
    PERFORM public.bhoomi_suspend('a0000000-0000-4000-8000-000000000004',true);
    RAISE EXCEPTION 'Moderator suspended a member';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT public.bhoomi_change_status(current_setting('bhoomi.test_listing')::uuid,'published','Test approval',true) IS NOT NULL AS approved;

DO $$ BEGIN
  IF jsonb_array_length(public.bhoomi_duplicates(18.56712,73.81001,100000)) <> 1 THEN
    RAISE EXCEPTION 'PostGIS duplicate query did not find the approved listing';
  END IF;
END $$;

SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$
DECLARE result jsonb; search jsonb;
BEGIN
  result:=public.bhoomi_listing_detail(current_setting('bhoomi.test_listing'),true);
  search:=public.bhoomi_search('{"query":"SQL test home"}');
  IF public.bhoomi_search('{"query":"SQL test home","city":"Pune","type":"buy","minPrice":100000,"maxPrice":100000,"south":18.57,"north":18.57,"west":73.81,"east":73.81}')->>'total' <> '1'
    OR public.bhoomi_search('{"query":"SQL test home","city":"Mumbai"}')->>'total' <> '0'
    OR public.bhoomi_search('{"query":"SQL test home","type":"rent"}')->>'total' <> '0'
    OR public.bhoomi_search('{"query":"SQL test home","maxPrice":99999}')->>'total' <> '0'
    OR public.bhoomi_search('{"query":"SQL test home","south":18.56,"north":18.56,"west":73.81,"east":73.81}')->>'total' <> '0' THEN
    RAISE EXCEPTION 'City, transaction type, price, or rounded bounds filtering failed';
  END IF;
  IF public.bhoomi_search('{"query":"SQL test home","nearLat":18.57,"nearLng":73.81,"nearRadiusKm":1}')->>'total' <> '1'
    OR public.bhoomi_search('{"query":"SQL test home","nearLat":18.55,"nearLng":73.81,"nearRadiusKm":1}')->>'total' <> '0'
    OR public.bhoomi_search('{"query":"SQL test home","collegeLat":18.56712,"collegeLng":73.81001,"maxDistanceKm":0.1}')->>'total' <> '0' THEN
    RAISE EXCEPTION 'Radius filters did not use the redacted public point';
  END IF;
  IF result IS NULL OR result->'data'->'location'->>'address_line' IS NOT NULL
    OR result->'data' ? 'lister_id' OR result->'data'->'location'->>'latitude' <> '18.57'
    OR jsonb_array_length(result->'versions')<>0 OR search->>'total'<>'1' THEN
    RAISE EXCEPTION 'Public listing projection failed: %', result;
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000002',true);
DO $$ BEGIN
  IF public.bhoomi_edit_listing(current_setting('bhoomi.test_listing')::uuid,'Other edit','No access',100) IS NOT NULL THEN
    RAISE EXCEPTION 'Cross-account edit succeeded';
  END IF;
  BEGIN
    UPDATE public.profiles SET role='admin' WHERE id=auth.uid();
    RAISE EXCEPTION 'Member changed their role directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.bhoomi_suspend('a0000000-0000-4000-8000-000000000004',true);
    RAISE EXCEPTION 'Member suspended another account';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('bhoomi.test_thread',public.bhoomi_inquire(current_setting('bhoomi.test_listing')::uuid,'Can I visit?',current_date+1)->>'conversation_id',true);
SELECT public.bhoomi_favorite(current_setting('bhoomi.test_listing')::uuid,true);
SELECT public.bhoomi_report(current_setting('bhoomi.test_listing')::uuid,'Test report');

SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000004',true);
DO $$ BEGIN
  IF EXISTS (SELECT FROM public.messages WHERE conversation_id=current_setting('bhoomi.test_thread')::uuid)
    OR EXISTS (SELECT FROM public.visit_requests WHERE conversation_id=current_setting('bhoomi.test_thread')::uuid)
    OR public.bhoomi_send_message(current_setting('bhoomi.test_thread')::uuid,'Other account') IS NOT NULL
    OR EXISTS (SELECT FROM public.favorites WHERE property_id=current_setting('bhoomi.test_listing')::uuid) THEN
    RAISE EXCEPTION 'Cross-account participant or favorite isolation failed';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000001',true);
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM public.messages WHERE conversation_id=current_setting('bhoomi.test_thread')::uuid)
    OR NOT EXISTS (SELECT FROM public.notifications WHERE kind='inquiry')
    OR public.bhoomi_send_message(current_setting('bhoomi.test_thread')::uuid,'Yes') IS NULL THEN
    RAISE EXCEPTION 'Listing owner could not access inbox';
  END IF;
END $$;
SELECT set_config('bhoomi.edit_test',public.bhoomi_edit_listing(current_setting('bhoomi.test_listing')::uuid,'Edited home','Back to moderation',100001)->>'status',true);
DO $$ BEGIN
  IF current_setting('bhoomi.edit_test') <> 'pending_review' THEN RAISE EXCEPTION 'Edited public listing skipped review'; END IF;
END $$;

DO $$
DECLARE history jsonb:=public.bhoomi_listing_detail(current_setting('bhoomi.test_listing'),true)->'versions';
BEGIN
  IF jsonb_array_length(history)<>3
    OR history->0->'snapshot'->>'title' IS DISTINCT FROM 'Edited home'
    OR history->2->'snapshot'->>'title' IS DISTINCT FROM 'SQL test home' THEN
    RAISE EXCEPTION 'Listing snapshots did not preserve the original title';
  END IF;
  BEGIN
    UPDATE public.property_versions SET snapshot='{}' WHERE property_id=current_setting('bhoomi.test_listing')::uuid;
    RAISE EXCEPTION 'Owner overwrote a historical snapshot';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000003',true);
DO $$ BEGIN
  IF NOT public.bhoomi_suspend('a0000000-0000-4000-8000-000000000004',true) THEN
    RAISE EXCEPTION 'Admin could not suspend a member';
  END IF;
  IF NOT EXISTS (SELECT FROM jsonb_array_elements(public.bhoomi_admin_data('audit')) a
    WHERE a->>'action'='account_suspension' AND a->>'entity_id'='a0000000-0000-4000-8000-000000000004') THEN
    RAISE EXCEPTION 'Admin suspension audit record missing';
  END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000004',true);
DO $$ BEGIN
  IF public.bhoomi_member() IS NOT NULL THEN RAISE EXCEPTION 'Suspended user retained member access'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000001',true);

RESET ROLE;
INSERT INTO public.system_settings(key,value) VALUES('restrict_registration','true') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO public.allowed_users(email) VALUES('owner-test@example.invalid');
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF public.bhoomi_member() IS NULL THEN RAISE EXCEPTION 'Approved user denied'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000002',true);
DO $$ BEGIN
  IF public.bhoomi_member() IS NOT NULL THEN RAISE EXCEPTION 'Allowlist denied user admitted'; END IF;
END $$;
ROLLBACK;

-- Validate storage reservation ownership and public visibility independently.
BEGIN;
INSERT INTO auth.users (id,email,email_confirmed_at,raw_user_meta_data)
VALUES ('b0000000-0000-4000-8000-000000000001','upload-test@example.invalid',now(),'{}'),
       ('b0000000-0000-4000-8000-000000000002','other-upload-test@example.invalid',now(),'{}');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000001',true);
SELECT set_config('bhoomi.upload_test',public.bhoomi_upload_path('webp'),true);
INSERT INTO storage.objects(bucket_id,name) VALUES('property-images',current_setting('bhoomi.upload_test'));
DO $$ BEGIN
  IF NOT public.bhoomi_reserve_geocode() THEN RAISE EXCEPTION 'Initial geocoder lease denied'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000002',true);
DO $$ BEGIN
  IF public.bhoomi_reserve_geocode() THEN RAISE EXCEPTION 'Geocoder lease was not shared across accounts'; END IF;
  IF EXISTS (SELECT FROM storage.objects WHERE name=current_setting('bhoomi.upload_test')) THEN
    RAISE EXCEPTION 'Private image accessible to another account';
  END IF;
  BEGIN
    INSERT INTO storage.objects(bucket_id,name) VALUES('property-images','b0000000-0000-4000-8000-000000000002/unreserved.webp');
    RAISE EXCEPTION 'Storage permitted unreserved upload';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
ROLLBACK;
