-- Apply after beta-access.sql. Existing active accounts are permanent, not beta seats.
BEGIN;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='sf_profiles' AND column_name='membership_kind') THEN
  ALTER TABLE public.sf_profiles ADD COLUMN membership_kind text NOT NULL DEFAULT 'beta' CHECK(membership_kind IN ('permanent','beta'));
  UPDATE public.sf_profiles SET membership_kind='permanent' WHERE status='active';
 END IF;
END $$;
UPDATE public.sf_profiles SET membership_kind='permanent' WHERE user_id IN ('c8f675e4-273c-4aa6-ac84-789233213017','5b0fda3c-fca8-4b13-b230-00314766b7a5','242acbe1-12bb-4f06-b5bb-378ab5cd97b9');
CREATE TABLE IF NOT EXISTS public.sf_beta_settings(id boolean PRIMARY KEY DEFAULT true CHECK(id),status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','closing','closed')));
INSERT INTO public.sf_beta_settings(id) VALUES(true) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS public.sf_beta_deletions(user_id uuid PRIMARY KEY,application_id uuid,created_at timestamptz NOT NULL DEFAULT now(),lease_until timestamptz,lease_token uuid,attempts integer NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS public.sf_request_limits(key text PRIMARY KEY,hits integer NOT NULL,expires_at timestamptz NOT NULL);
ALTER TABLE public.sf_beta_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sf_beta_deletions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sf_request_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_beta_settings,public.sf_beta_deletions,public.sf_request_limits FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.sf_beta_settings,public.sf_beta_deletions,public.sf_request_limits TO service_role;
UPDATE public.sf_beta_applications SET expires_at=NULL;
CREATE OR REPLACE FUNCTION public.sf_beta_capacity() RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,pg_temp AS $$
 SELECT jsonb_build_object('limit',50,'active',(SELECT count(*) FROM sf_profiles WHERE status='active' AND membership_kind='beta'),'reserved',(SELECT count(*) FROM sf_beta_applications WHERE status IN ('approved','registering') AND user_id IS NULL),'state',(SELECT status FROM sf_beta_settings WHERE id),'deleting',(SELECT count(*) FROM sf_beta_deletions))
$$;
-- Only the server can grant membership; pending/removed members cannot read their old JWT's data.
CREATE OR REPLACE FUNCTION public.sf_member_active(member_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT EXISTS(SELECT 1 FROM sf_profiles p WHERE p.user_id=member_id AND p.status='active' AND (p.membership_kind='permanent' OR (SELECT status FROM sf_beta_settings WHERE id)='open'))
$$;
REVOKE ALL ON FUNCTION public.sf_member_active(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sf_member_active(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.sf_own_membership() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT jsonb_build_object('active',sf_member_active(auth.uid()),'kind',(SELECT membership_kind FROM sf_profiles WHERE user_id=auth.uid()))
$$;
REVOKE ALL ON FUNCTION public.sf_own_membership() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.sf_own_membership() TO authenticated;
DROP POLICY IF EXISTS sf_accounts_read_own ON public.sf_accounts;
CREATE POLICY sf_accounts_read_own ON public.sf_accounts FOR SELECT TO authenticated USING ((select auth.uid())::text=user_id AND (select (public.sf_own_membership()->>'active')::boolean));
CREATE OR REPLACE FUNCTION public.sf_request_budget(budget_key text,max_hits integer,window_seconds integer) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE used integer;
BEGIN
 IF current_user<>'service_role' OR char_length(budget_key)>160 OR max_hits<1 OR max_hits>1000 OR window_seconds<1 OR window_seconds>86400 THEN RAISE EXCEPTION 'Not authorized';END IF;
 DELETE FROM sf_request_limits WHERE expires_at<now()-interval '1 day';
 INSERT INTO sf_request_limits(key,hits,expires_at) VALUES(budget_key,1,now()+make_interval(secs=>window_seconds)) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN sf_request_limits.expires_at<=now() THEN 1 ELSE sf_request_limits.hits+1 END,expires_at=CASE WHEN sf_request_limits.expires_at<=now() THEN excluded.expires_at ELSE sf_request_limits.expires_at END RETURNING hits INTO used;
 RETURN used<=max_hits;
END $$;
-- Never accept a client-supplied permanent flag. The explicit IDs are an additional deletion guard.
CREATE OR REPLACE FUNCTION public.sf_beta_queue(member_id uuid,application_id uuid DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF coalesce(current_setting('role',true),'')<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 IF member_id IN ('c8f675e4-273c-4aa6-ac84-789233213017','5b0fda3c-fca8-4b13-b230-00314766b7a5','242acbe1-12bb-4f06-b5bb-378ab5cd97b9') OR EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=member_id AND membership_kind='permanent') THEN RETURN false;END IF;
 IF NOT EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=member_id AND membership_kind='beta') AND NOT EXISTS(SELECT 1 FROM auth.users WHERE id=member_id AND raw_app_meta_data->>'fitwars_account_type'='beta') THEN RETURN false;END IF;
 UPDATE sf_profiles SET status='rejected' WHERE user_id=member_id AND membership_kind='beta';
 INSERT INTO sf_beta_deletions(user_id,application_id) VALUES(member_id,application_id) ON CONFLICT(user_id) DO NOTHING;
 RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_attach(ticket text,member_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications;
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 SELECT * INTO a FROM sf_beta_applications WHERE ticket_hash=ticket FOR UPDATE;
 IF (SELECT status FROM sf_beta_settings WHERE id)<>'open' OR a.id IS NULL OR a.status<>'registering' OR a.user_id IS NOT NULL OR NOT EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=member_id AND membership_kind='beta' AND status='pending' AND lower(email)=lower(a.email)) THEN RETURN false;END IF;
 UPDATE sf_beta_applications SET user_id=member_id,status='waiting',claim_until=NULL WHERE id=a.id;RETURN true;
END $$;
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
 c:=sf_beta_capacity();IF a.status<>'approved' AND (c->>'active')::integer+(c->>'reserved')::integer>=50 THEN RETURN jsonb_build_object('ok',false,'reason','full');END IF;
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
 c:=sf_beta_capacity();IF p.status='active' OR (SELECT status FROM sf_beta_settings WHERE id)<>'open' OR (c->>'active')::integer+(c->>'reserved')::integer>=50 THEN RETURN jsonb_build_object('ok',false,'reason','full');END IF;
 INSERT INTO sf_social_profiles(user_id,handle,name,role,created_at) VALUES(p.user_id::text,'u-'||replace(gen_random_uuid()::text,'-',''),p.display_name,'user',(extract(epoch FROM now())*1000)::bigint) ON CONFLICT(user_id) DO NOTHING;
 UPDATE sf_profiles SET status='active' WHERE id=p.id;RETURN jsonb_build_object('ok',true);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_claim(ticket text) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications;
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);SELECT * INTO a FROM sf_beta_applications WHERE ticket_hash=ticket FOR UPDATE;
 IF (SELECT status FROM sf_beta_settings WHERE id)<>'open' OR a.id IS NULL OR a.status<>'approved' OR a.user_id IS NOT NULL THEN RETURN NULL;END IF;
 UPDATE sf_beta_applications SET status='registering',claim_until=now()+interval '10 minutes' WHERE id=a.id;RETURN jsonb_build_object('id',a.id,'email',a.email,'name',a.name);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_finish(ticket text,member_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications;
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);SELECT * INTO a FROM sf_beta_applications WHERE ticket_hash=ticket FOR UPDATE;
 IF (SELECT status FROM sf_beta_settings WHERE id)<>'open' OR a.id IS NULL OR a.status<>'registering' OR a.claim_until IS NULL OR a.claim_until<=now() OR NOT EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=member_id AND membership_kind='beta' AND status='pending' AND lower(email)=lower(a.email)) THEN RETURN false;END IF;
 INSERT INTO sf_social_profiles(user_id,handle,name,role,created_at) VALUES(member_id::text,'u-'||replace(gen_random_uuid()::text,'-',''),a.name,'user',(extract(epoch FROM now())*1000)::bigint);
 UPDATE sf_profiles SET status='active' WHERE user_id=member_id;UPDATE sf_beta_applications SET status='registered',user_id=member_id,claim_until=NULL,expires_at=NULL WHERE id=a.id;RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_close(actor uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p record;
BEGIN
 IF coalesce(current_setting('role',true),'')<>'service_role' OR NOT sf_member_active(actor) OR NOT EXISTS(SELECT 1 FROM sf_social_profiles WHERE user_id=actor::text AND role='admin') OR NOT EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=actor AND membership_kind='permanent') THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 UPDATE sf_beta_settings SET status='closing' WHERE id;
 FOR p IN SELECT user_id FROM sf_profiles WHERE membership_kind='beta' AND user_id IS NOT NULL UNION SELECT id FROM auth.users WHERE raw_app_meta_data->>'fitwars_account_type'='beta' LOOP PERFORM sf_beta_queue(p.user_id);END LOOP;
 -- Account-less applications contain no storage objects and can be removed immediately.
 DELETE FROM sf_moderation_audit WHERE target_id IN (SELECT id::text FROM sf_beta_applications WHERE user_id IS NULL);
 DELETE FROM sf_beta_applications WHERE user_id IS NULL;
 DELETE FROM sf_profiles WHERE membership_kind='beta' AND user_id IS NULL;
 RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_cleanup_claim() RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE job sf_beta_deletions;
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 SELECT * INTO job FROM sf_beta_deletions WHERE lease_until IS NULL OR lease_until<now() ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF job.user_id IS NULL THEN
  IF NOT EXISTS(SELECT 1 FROM sf_beta_deletions) THEN UPDATE sf_beta_settings SET status='closed' WHERE id AND status='closing';END IF;RETURN NULL;
 END IF;
 IF EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=job.user_id AND membership_kind='permanent') OR job.user_id IN ('c8f675e4-273c-4aa6-ac84-789233213017','5b0fda3c-fca8-4b13-b230-00314766b7a5','242acbe1-12bb-4f06-b5bb-378ab5cd97b9') THEN RAISE EXCEPTION 'Permanent account protected';END IF;
 UPDATE sf_beta_deletions SET lease_until=now()+interval '2 minutes',lease_token=gen_random_uuid(),attempts=attempts+1 WHERE user_id=job.user_id RETURNING * INTO job;
 RETURN jsonb_build_object('user_id',job.user_id,'lease_token',job.lease_token);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_purge_data(member_id uuid,job_token uuid) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE uid text:=member_id::text;targets text[];
BEGIN
 IF current_user<>'service_role' OR member_id IN ('c8f675e4-273c-4aa6-ac84-789233213017','5b0fda3c-fca8-4b13-b230-00314766b7a5','242acbe1-12bb-4f06-b5bb-378ab5cd97b9') OR EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=member_id AND membership_kind='permanent') OR NOT EXISTS(SELECT 1 FROM sf_beta_deletions WHERE user_id=member_id AND lease_token=job_token AND lease_until>now()) THEN RAISE EXCEPTION 'Not authorized';END IF;
 SELECT array_agg(id) INTO targets FROM (SELECT id FROM sf_social_posts WHERE user_id=uid UNION SELECT id FROM sf_social_comments WHERE user_id=uid OR post_id IN (SELECT id FROM sf_social_posts WHERE user_id=uid) UNION SELECT id::text FROM sf_beta_applications WHERE user_id=member_id) x;
 DELETE FROM sf_social_reports WHERE user_id=uid OR target_id=uid OR target_id=ANY(targets);
 DELETE FROM sf_moderation_audit WHERE user_id=uid OR target_id=uid OR target_id=ANY(targets);
 DELETE FROM sf_social_comments WHERE user_id=uid OR post_id IN (SELECT id FROM sf_social_posts WHERE user_id=uid);
 DELETE FROM sf_social_likes WHERE user_id=uid OR post_id IN (SELECT id FROM sf_social_posts WHERE user_id=uid);
 DELETE FROM sf_social_posts WHERE user_id=uid;
 DELETE FROM sf_friendships WHERE from_id=uid OR to_id=uid;
 DELETE FROM sf_social_blocks WHERE user_id=uid OR target_id=uid;
 DELETE FROM sf_challenge_members WHERE user_id=uid OR challenge_id IN (SELECT id FROM sf_challenges WHERE user_id=uid);
 DELETE FROM sf_challenges WHERE user_id=uid;
 DELETE FROM sf_exercise_catalog WHERE user_id=uid;
 DELETE FROM sf_social_profiles WHERE user_id=uid;
 DELETE FROM sf_coach_requests WHERE user_id=uid;
 DELETE FROM sf_accounts WHERE user_id=uid;
 DELETE FROM sf_beta_feedback WHERE user_id=member_id;
 DELETE FROM sf_beta_applications WHERE user_id=member_id;
 DELETE FROM sf_profiles WHERE user_id=member_id;
 RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_cleanup_done(member_id uuid,job_token uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF coalesce(current_setting('role',true),'')<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 IF EXISTS(SELECT 1 FROM auth.users WHERE id=member_id) THEN RETURN false;END IF;
 DELETE FROM sf_beta_deletions WHERE user_id=member_id AND lease_token=job_token;
 IF NOT EXISTS(SELECT 1 FROM sf_beta_deletions) THEN UPDATE sf_beta_settings SET status='closed' WHERE id AND status='closing';END IF;RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.sf_request_budget(text,integer,integer),public.sf_beta_queue(uuid,uuid),public.sf_beta_attach(text,uuid),public.sf_beta_close(uuid),public.sf_beta_cleanup_claim(),public.sf_beta_purge_data(uuid,uuid),public.sf_beta_cleanup_done(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sf_request_budget(text,integer,integer),public.sf_beta_queue(uuid,uuid),public.sf_beta_attach(text,uuid),public.sf_beta_close(uuid),public.sf_beta_cleanup_claim(),public.sf_beta_purge_data(uuid,uuid),public.sf_beta_cleanup_done(uuid,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.sf_member_batch(member_id uuid,statements jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 IF NOT sf_member_active(member_id) THEN RAISE EXCEPTION 'Membership revoked';END IF;
 RETURN sf_db_batch(statements);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_sweep() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p record;
BEGIN
 IF coalesce(current_setting('role',true),'')<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 FOR p IN SELECT u.id FROM auth.users u LEFT JOIN sf_profiles p ON p.user_id=u.id WHERE u.raw_app_meta_data->>'fitwars_account_type'='beta' AND u.created_at<now()-interval '15 minutes' AND (p.user_id IS NULL OR (p.status='pending' AND NOT EXISTS(SELECT 1 FROM sf_beta_applications a WHERE a.user_id=u.id))) LOOP PERFORM sf_beta_queue(p.id);END LOOP;
 DELETE FROM sf_beta_applications WHERE user_id IS NULL AND status='registering' AND coalesce(claim_until,created_at+interval '15 minutes')<now();
END $$;
REVOKE ALL ON FUNCTION public.sf_member_batch(uuid,jsonb),public.sf_beta_sweep() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sf_member_batch(uuid,jsonb),public.sf_beta_sweep() TO service_role;
CREATE OR REPLACE FUNCTION public.sf_beta_send_feedback(member_id uuid,feedback_category text,feedback_message text,feedback_screen text) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 IF NOT sf_member_active(member_id) THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(member_id::text,731824913));
 IF (SELECT count(*) FROM sf_beta_feedback WHERE user_id=member_id AND created_at>now()-interval '24 hours')>=10 THEN RETURN false;END IF;
 INSERT INTO sf_beta_feedback(user_id,category,message,screen) VALUES(member_id,feedback_category,feedback_message,left(feedback_screen,100));RETURN true;
END $$;
-- No secrets in cron: the callback may only process jobs already authorized by the admin.
SELECT cron.schedule('fitwars-beta-cleanup','* * * * *',$cron$ SELECT net.http_post(url:='https://qzuyjhctzklobpmjngur.supabase.co/functions/v1/fitwars-api/beta-cleanup',headers:='{"Content-Type":"application/json"}'::jsonb,body:='{}'::jsonb) WHERE EXISTS(SELECT 1 FROM public.sf_beta_deletions) OR EXISTS(SELECT 1 FROM public.sf_beta_settings WHERE status='closing') OR EXISTS(SELECT 1 FROM auth.users u WHERE raw_app_meta_data->>'fitwars_account_type'='beta' AND created_at<now()-interval '15 minutes' AND NOT EXISTS(SELECT 1 FROM public.sf_beta_applications a WHERE a.user_id=u.id)); $cron$);
COMMIT;
