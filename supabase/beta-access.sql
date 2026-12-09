BEGIN;
CREATE TABLE IF NOT EXISTS public.sf_beta_applications(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),email text NOT NULL,name text NOT NULL,
 experience text NOT NULL,device text NOT NULL,source text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','approved','registering','registered','rejected')),
 ticket_hash text NOT NULL UNIQUE CHECK(ticket_hash ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),expires_at timestamptz,claim_until timestamptz,user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS sf_beta_application_email ON public.sf_beta_applications(lower(email));
CREATE INDEX IF NOT EXISTS sf_beta_application_queue ON public.sf_beta_applications(status,created_at);
CREATE TABLE IF NOT EXISTS public.sf_beta_feedback(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES auth.users(id),
 category text NOT NULL CHECK(category IN ('Fehler','Unverständlich','Idee','Test-Rückblick')),
 message text NOT NULL CHECK(char_length(message) BETWEEN 5 AND 3000),screen text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','done')),created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sf_beta_feedback_queue ON public.sf_beta_feedback(status,created_at);
ALTER TABLE public.sf_beta_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sf_beta_feedback ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_beta_applications,public.sf_beta_feedback FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.sf_beta_applications,public.sf_beta_feedback TO service_role;
CREATE OR REPLACE FUNCTION public.sf_beta_capacity() RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public,pg_temp AS $$
 SELECT jsonb_build_object('limit',50,'active',(SELECT count(*) FROM sf_profiles WHERE status='active'),'reserved',(SELECT count(*) FROM sf_beta_applications WHERE (status='approved' AND expires_at>now()) OR (status='registering' AND claim_until>now())))
$$;
CREATE OR REPLACE FUNCTION public.sf_beta_review(actor uuid,application_id uuid,decision text,new_hash text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications; capacity jsonb; occupied integer;
BEGIN
 IF current_user<>'service_role' OR NOT EXISTS(SELECT 1 FROM sf_social_profiles s JOIN sf_profiles p ON p.user_id::text=s.user_id WHERE s.user_id=actor::text AND s.role='admin' AND p.status='active') THEN RAISE EXCEPTION 'Not authorized'; END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 SELECT * INTO a FROM sf_beta_applications WHERE id=application_id FOR UPDATE;
 IF a.id IS NULL OR a.status IN ('registered','registering') OR decision NOT IN ('approve','reject','invite') THEN RETURN jsonb_build_object('ok',false,'reason','stale'); END IF;
 IF decision='reject' THEN UPDATE sf_beta_applications SET status='rejected',expires_at=NULL WHERE id=a.id; RETURN jsonb_build_object('ok',true); END IF;
 IF NOT(a.status='approved' AND a.expires_at>now()) THEN
  capacity:=sf_beta_capacity();occupied:=(capacity->>'active')::integer+(capacity->>'reserved')::integer;
  IF occupied>=50 THEN RETURN jsonb_build_object('ok',false,'reason','full'); END IF;
 END IF;
 IF decision='invite' AND (new_hash IS NULL OR new_hash !~ '^[a-f0-9]{64}$') THEN RAISE EXCEPTION 'Invalid token'; END IF;
 UPDATE sf_beta_applications SET status='approved',expires_at=now()+interval '7 days',ticket_hash=CASE WHEN decision='invite' THEN new_hash ELSE ticket_hash END WHERE id=a.id;
 INSERT INTO sf_moderation_audit(id,user_id,action,target_id,created_at) VALUES(gen_random_uuid()::text,actor::text,'beta_'||decision,a.id::text,(extract(epoch FROM now())*1000)::bigint);
 RETURN jsonb_build_object('ok',true);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_legacy_review(actor uuid,profile_id uuid,decision text) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE p sf_profiles; capacity jsonb;
BEGIN
 IF current_user<>'service_role' OR NOT EXISTS(SELECT 1 FROM sf_social_profiles s JOIN sf_profiles p ON p.user_id::text=s.user_id WHERE s.user_id=actor::text AND s.role='admin' AND p.status='active') THEN RAISE EXCEPTION 'Not authorized'; END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 SELECT * INTO p FROM sf_profiles WHERE id=profile_id FOR UPDATE;
 IF p.id IS NULL OR p.user_id IS NULL OR p.status='active' OR p.user_id=actor OR decision NOT IN ('approve','reject') THEN RETURN jsonb_build_object('ok',false,'reason','stale'); END IF;
 IF decision='approve' THEN capacity:=sf_beta_capacity();IF (capacity->>'active')::integer+(capacity->>'reserved')::integer>=50 THEN RETURN jsonb_build_object('ok',false,'reason','full');END IF;
 INSERT INTO sf_social_profiles(user_id,handle,name,role,created_at) VALUES(p.user_id::text,'u-'||replace(gen_random_uuid()::text,'-',''),p.display_name,'user',(extract(epoch FROM now())*1000)::bigint) ON CONFLICT(user_id) DO NOTHING;
 END IF;
 UPDATE sf_profiles SET status=CASE WHEN decision='approve' THEN 'active' ELSE 'rejected' END WHERE id=p.id;
 INSERT INTO sf_moderation_audit(id,user_id,action,target_id,created_at) VALUES(gen_random_uuid()::text,actor::text,decision||'_registration',p.user_id::text,(extract(epoch FROM now())*1000)::bigint);
 RETURN jsonb_build_object('ok',true);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_claim(ticket text) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications; capacity jsonb;
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 SELECT * INTO a FROM sf_beta_applications WHERE ticket_hash=ticket FOR UPDATE;
 IF a.id IS NULL OR a.status<>'approved' OR a.expires_at IS NULL OR a.expires_at<=now() THEN RETURN NULL; END IF;
 capacity:=sf_beta_capacity();IF (capacity->>'active')::integer+(capacity->>'reserved')::integer>50 THEN RETURN NULL;END IF;
 UPDATE sf_beta_applications SET status='registering',claim_until=now()+interval '10 minutes' WHERE id=a.id;
 RETURN jsonb_build_object('id',a.id,'email',a.email,'name',a.name);
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_finish(ticket text,member_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a sf_beta_applications; capacity jsonb;
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 SELECT * INTO a FROM sf_beta_applications WHERE ticket_hash=ticket FOR UPDATE;
 IF a.id IS NULL OR a.status<>'registering' OR a.claim_until IS NULL OR a.claim_until<=now() OR NOT EXISTS(SELECT 1 FROM sf_profiles p WHERE p.user_id=member_id AND p.status='pending' AND lower(p.email)=lower(a.email)) THEN RETURN false;END IF;
 capacity:=sf_beta_capacity();IF (capacity->>'active')::integer+(capacity->>'reserved')::integer>50 THEN RETURN false;END IF;
 INSERT INTO sf_social_profiles(user_id,handle,name,role,created_at) VALUES(member_id::text,'u-'||replace(gen_random_uuid()::text,'-',''),a.name,'user',(extract(epoch FROM now())*1000)::bigint);
 UPDATE sf_profiles SET status='active' WHERE user_id=member_id AND status='pending';
 UPDATE sf_beta_applications SET status='registered',user_id=member_id,claim_until=NULL WHERE id=a.id;
 RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.sf_beta_abort(ticket text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
 IF current_user<>'service_role' THEN RAISE EXCEPTION 'Not authorized';END IF;
 PERFORM pg_advisory_xact_lock(731824912);
 UPDATE sf_beta_applications SET status='approved',claim_until=NULL WHERE ticket_hash=ticket AND status='registering' AND user_id IS NULL;
END $$;
REVOKE ALL ON FUNCTION public.sf_beta_capacity(),public.sf_beta_review(uuid,uuid,text,text),public.sf_beta_legacy_review(uuid,uuid,text),public.sf_beta_claim(text),public.sf_beta_finish(text,uuid),public.sf_beta_abort(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sf_beta_capacity(),public.sf_beta_review(uuid,uuid,text,text),public.sf_beta_legacy_review(uuid,uuid,text),public.sf_beta_claim(text),public.sf_beta_finish(text,uuid),public.sf_beta_abort(text) TO service_role;
CREATE OR REPLACE FUNCTION public.sf_beta_send_feedback(member_id uuid,feedback_category text,feedback_message text,feedback_screen text) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
 IF current_user<>'service_role' OR NOT EXISTS(SELECT 1 FROM sf_profiles WHERE user_id=member_id AND status='active') THEN RAISE EXCEPTION 'Not authorized'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(member_id::text,731824913));
 IF (SELECT count(*) FROM sf_beta_feedback WHERE user_id=member_id AND created_at>now()-interval '24 hours')>=10 THEN RETURN false; END IF;
 INSERT INTO sf_beta_feedback(user_id,category,message,screen) VALUES(member_id,feedback_category,feedback_message,left(feedback_screen,100));RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.sf_beta_send_feedback(uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sf_beta_send_feedback(uuid,text,text,text) TO service_role;
COMMIT;
