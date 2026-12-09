-- Auth accounts are created through the Supabase Admin API, not by inserting auth.users.
CREATE TABLE public.sf_profiles(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,display_name text NOT NULL,email text UNIQUE,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active')));
ALTER TABLE public.sf_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_profiles FROM anon,authenticated;
GRANT SELECT ON public.sf_profiles TO authenticated;
GRANT ALL ON public.sf_profiles TO service_role;
CREATE POLICY sf_profiles_own ON public.sf_profiles FOR SELECT TO authenticated USING ((select auth.uid())=user_id);
