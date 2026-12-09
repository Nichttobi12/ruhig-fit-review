-- Preparation only. No public enrollment is enabled by this migration.
BEGIN;
ALTER TABLE public.sf_beta_settings ADD COLUMN IF NOT EXISTS seat_limit integer NOT NULL DEFAULT 100 CHECK(seat_limit BETWEEN 1 AND 500);
ALTER TABLE public.sf_beta_settings ADD COLUMN IF NOT EXISTS auto_enroll boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION public.sf_beta_capacity() RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,pg_temp AS $$
 SELECT jsonb_build_object('limit',(SELECT seat_limit FROM sf_beta_settings WHERE id),'mode',CASE WHEN (SELECT auto_enroll FROM sf_beta_settings WHERE id) THEN 'auto' ELSE 'manual' END,'active',(SELECT count(*) FROM sf_profiles WHERE status='active' AND membership_kind='beta'),'reserved',(SELECT count(*) FROM sf_beta_applications a WHERE (a.status IN ('approved','registering') AND a.user_id IS NULL) OR (a.status='approved' AND a.user_id IS NOT NULL AND a.expires_at>now() AND EXISTS(SELECT 1 FROM sf_profiles p WHERE p.user_id=a.user_id AND p.status='pending' AND p.membership_kind='beta'))),'state',(SELECT status FROM sf_beta_settings WHERE id),'deleting',(SELECT count(*) FROM sf_beta_deletions))
$$;
CREATE OR REPLACE FUNCTION public.sf_beta_review(actor uuid,application_id uuid,decision text,new_hash text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications;c jsonb;
BEGIN
 IF current_user<>'service_role' OR NOT sf_member_active(actor) OR NOT EXISTS(SELECT 1 FROM sf_social_profiles WHERE user_id=actor::text AND role='admin') THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 SELECT * INTO a FROM sf_beta_applications WHERE id=application_id FOR UPDATE;
 IF a.id IS NULL OR decision NOT IN ('approve','reject','invite') THEN RETURN jsonb_build_object('ok',false,'reason','stale');END IF;
 IF a.user_id IS NOT NULL AND EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=a.user_id AND membership_kind='permanent') THEN RETURN jsonb_build_object('ok',false,'reason','permanent');END IF;
 IF decision='reject' THEN
  IF a.user_id IS NOT NULL THEN IF NOT sf_beta_queue(a.user_id,a.id) THEN RETURN jsonb_build_object('ok',false);END IF;UPDATE sf_beta_applications SET status='rejected' WHERE id=a.id;
  ELSE DELETE FROM sf_moderation_audit WHERE target_id=a.id::text;DELETE FROM sf_beta_applications WHERE id=a.id;END IF;
  RETURN jsonb_build_object('ok',true);
 END IF;
 IF (SELECT status FROM sf_beta_settings WHERE id)<>'open' OR a.status IN ('registering','registered','rejected') THEN RETURN jsonb_build_object('ok',false,'reason','closed');END IF;
 IF decision='invite' THEN
  IF new_hash IS NULL OR new_hash !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid token';END IF;
  UPDATE sf_beta_applications SET ticket_hash=new_hash WHERE id=a.id;RETURN jsonb_build_object('ok',true);
 END IF;
 c:=sf_beta_capacity();IF a.status<>'approved' AND (c->>'active')::integer+(c->>'reserved')::integer>=(c->>'limit')::integer THEN RETURN jsonb_build_object('ok',false,'reason','full');END IF;
 IF a.user_id IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=a.user_id AND membership_kind='beta' AND status='pending') THEN RETURN jsonb_build_object('ok',false);END IF;
  INSERT INTO sf_social_profiles(user_id,handle,name,role,created_at) VALUES(a.user_id::text,'u-'||replace(gen_random_uuid()::text,'-',''),a.name,'user',(extract(epoch FROM now())*1000)::bigint) ON CONFLICT(user_id) DO NOTHING;
  UPDATE sf_profiles SET status='active' WHERE user_id=a.user_id;UPDATE sf_beta_applications SET status='registered',expires_at=NULL WHERE id=a.id;
 ELSE UPDATE sf_beta_applications SET status='approved',expires_at=NULL WHERE id=a.id;END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_legacy_review(actor uuid,profile_id uuid,decision text) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE p sf_profiles;c jsonb;
BEGIN
 IF current_user<>'service_role' OR NOT sf_member_active(actor) OR NOT EXISTS(SELECT 1 FROM sf_social_profiles WHERE user_id=actor::text AND role='admin') THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);SELECT * INTO p FROM sf_profiles WHERE id=profile_id FOR UPDATE;
 IF p.id IS NULL OR p.membership_kind<>'beta' OR p.user_id IS NULL OR p.user_id=actor OR decision NOT IN ('approve','reject') THEN RETURN jsonb_build_object('ok',false);END IF;
 IF decision='reject' THEN RETURN jsonb_build_object('ok',sf_beta_queue(p.user_id));END IF;
 c:=sf_beta_capacity();IF p.status='active' OR (SELECT status FROM sf_beta_settings WHERE id)<>'open' OR (c->>'active')::integer+(c->>'reserved')::integer>=(c->>'limit')::integer THEN RETURN jsonb_build_object('ok',false,'reason','full');END IF;
 INSERT INTO sf_social_profiles(user_id,handle,name,role,created_at) VALUES(p.user_id::text,'u-'||replace(gen_random_uuid()::text,'-',''),p.display_name,'user',(extract(epoch FROM now())*1000)::bigint) ON CONFLICT(user_id) DO NOTHING;
 UPDATE sf_profiles SET status='active' WHERE id=p.id;RETURN jsonb_build_object('ok',true);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_reserve_confirmation(member_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications;c jsonb;
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 IF NOT EXISTS(SELECT 1 FROM sf_beta_settings WHERE id AND status='open' AND auto_enroll) THEN RETURN false;END IF;
 SELECT * INTO a FROM sf_beta_applications WHERE user_id=member_id FOR UPDATE;
 IF a.id IS NULL OR a.status NOT IN ('waiting','approved') OR NOT EXISTS(SELECT 1 FROM sf_profiles p WHERE p.user_id=member_id AND p.membership_kind='beta' AND p.status='pending' AND lower(p.email)=lower(a.email)) THEN RETURN false;END IF;
 IF a.status='approved' AND a.expires_at>now() THEN RETURN true;END IF;
 c:=sf_beta_capacity();IF (c->>'active')::integer+(c->>'reserved')::integer>=(c->>'limit')::integer THEN RETURN false;END IF;
 UPDATE sf_beta_applications SET status='approved',expires_at=now()+interval '24 hours' WHERE id=a.id;RETURN true;
END $$;
-- A narrowly scoped privileged action is needed to verify auth.users confirmation.
-- It accepts only the authenticated caller ID supplied by the private API, never a form value.
CREATE OR REPLACE FUNCTION public.sf_beta_activate_confirmed(member_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications;p sf_profiles;c jsonb;
BEGIN
 IF coalesce(current_setting('role',true),'')<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 IF NOT EXISTS(SELECT 1 FROM sf_beta_settings WHERE id AND status='open' AND auto_enroll) THEN RETURN false;END IF;
 SELECT * INTO p FROM sf_profiles WHERE user_id=member_id FOR UPDATE;
 IF p.user_id IS NULL OR p.membership_kind<>'beta' OR p.status='rejected' THEN RETURN false;END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=member_id AND email_confirmed_at IS NOT NULL AND lower(email)=lower(p.email)) THEN RETURN false;END IF;
 IF p.status='active' THEN RETURN true;END IF;
 SELECT * INTO a FROM sf_beta_applications WHERE user_id=member_id FOR UPDATE;
 IF a.id IS NULL OR a.status<>'approved' OR a.expires_at IS NULL OR a.expires_at<=now() THEN RETURN false;END IF;
 c:=sf_beta_capacity();IF (c->>'active')::integer>=(c->>'limit')::integer THEN RETURN false;END IF;
 INSERT INTO sf_social_profiles(user_id,handle,name,role,created_at) VALUES(member_id::text,'u-'||replace(gen_random_uuid()::text,'-',''),p.display_name,'user',floor(extract(epoch FROM now())*1000)::bigint) ON CONFLICT(user_id) DO NOTHING;
 UPDATE sf_profiles SET status='active' WHERE user_id=member_id AND membership_kind='beta';
 UPDATE sf_beta_applications SET status='registered',expires_at=NULL,claim_until=NULL WHERE id=a.id;RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_expire_confirmations() RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a record;
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 FOR a IN SELECT b.id,b.user_id FROM sf_beta_applications b JOIN sf_profiles p ON p.user_id=b.user_id WHERE b.status='approved' AND b.expires_at<now() AND p.status='pending' AND p.membership_kind='beta' LOOP
  PERFORM sf_beta_queue(a.user_id,a.id);UPDATE sf_beta_applications SET status='rejected' WHERE id=a.id;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.sf_beta_reserve_confirmation(uuid),public.sf_beta_activate_confirmed(uuid),public.sf_beta_expire_confirmations() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sf_beta_reserve_confirmation(uuid),public.sf_beta_activate_confirmed(uuid),public.sf_beta_expire_confirmations() TO service_role;
COMMIT;
