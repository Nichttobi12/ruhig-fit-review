BEGIN;
ALTER TABLE public.sf_profiles DROP CONSTRAINT IF EXISTS sf_profiles_status_check;
ALTER TABLE public.sf_profiles ADD CONSTRAINT sf_profiles_status_check CHECK(status IN ('pending','active','rejected'));
ALTER TABLE public.sf_profiles ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS sf_profiles_name_lower ON public.sf_profiles(lower(display_name));
CREATE UNIQUE INDEX IF NOT EXISTS sf_profiles_email_lower ON public.sf_profiles(lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS sf_friendships_pair ON public.sf_friendships(least(from_id,to_id),greatest(from_id,to_id));
CREATE TABLE IF NOT EXISTS public.sf_signup_limits(key text PRIMARY KEY, window_start bigint NOT NULL, attempts integer NOT NULL);
ALTER TABLE public.sf_signup_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_signup_limits FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.sf_signup_limits TO service_role;
CREATE OR REPLACE FUNCTION public.sf_reserve_registration(visitor_key text) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE t bigint:=floor(extract(epoch FROM now())/3600); current_attempts integer; global_attempts integer;
BEGIN
 IF current_user<>'service_role' OR visitor_key !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Not authorized'; END IF;
 PERFORM pg_advisory_xact_lock(731824911);
 SELECT attempts INTO current_attempts FROM sf_signup_limits WHERE key=visitor_key AND window_start=t;
 SELECT attempts INTO global_attempts FROM sf_signup_limits WHERE key='global' AND window_start=t;
 IF coalesce(current_attempts,0)>=5 OR coalesce(global_attempts,0)>=40 THEN RETURN false; END IF;
 INSERT INTO sf_signup_limits(key,window_start,attempts) VALUES(visitor_key,t,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN sf_signup_limits.window_start=t THEN sf_signup_limits.attempts+1 ELSE 1 END,window_start=t;
 INSERT INTO sf_signup_limits(key,window_start,attempts) VALUES('global',t,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN sf_signup_limits.window_start=t THEN sf_signup_limits.attempts+1 ELSE 1 END,window_start=t;
 DELETE FROM sf_signup_limits WHERE window_start<t-48;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.sf_reserve_registration(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sf_reserve_registration(text) TO service_role;
-- Keep the existing accepted trio exactly as they are. No auto-connection for new members.
UPDATE public.sf_social_posts SET audience='friends' WHERE audience='site';
DROP POLICY IF EXISTS sf_accounts_read_own ON public.sf_accounts;
CREATE POLICY sf_accounts_read_own ON public.sf_accounts FOR SELECT TO authenticated USING ((select auth.uid())::text=user_id AND EXISTS(SELECT 1 FROM public.sf_profiles p WHERE p.user_id=(select auth.uid()) AND p.status='active'));
COMMIT;
