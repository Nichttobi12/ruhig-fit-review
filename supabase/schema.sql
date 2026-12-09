CREATE TABLE "sf_accounts" (
	"user_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"revision" bigint DEFAULT 0 NOT NULL,
	"updated_at" bigint DEFAULT 0 NOT NULL
);

CREATE TABLE "sf_challenge_members" (
	"id" text PRIMARY KEY NOT NULL,
	"challenge_id" text NOT NULL,
	"user_id" text NOT NULL,
	"progress" bigint DEFAULT 0 NOT NULL
);

CREATE UNIQUE INDEX "sf_challenge_user" ON "sf_challenge_members" ("challenge_id","user_id");
CREATE TABLE "sf_challenges" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"goal" bigint NOT NULL,
	"start" bigint NOT NULL,
	"end" bigint NOT NULL
);

CREATE TABLE "sf_coach_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"hash" text NOT NULL,
	"answer" text,
	"created_at" bigint NOT NULL
);

CREATE INDEX "sf_coach_user_date" ON "sf_coach_requests" ("user_id","created_at");
CREATE TABLE "sf_exercise_catalog" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"payload" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" bigint NOT NULL
);

CREATE TABLE "sf_friendships" (
	"id" text PRIMARY KEY NOT NULL,
	"from_id" text NOT NULL,
	"to_id" text NOT NULL,
	"status" text NOT NULL,
	"created_at" bigint NOT NULL
);

CREATE TABLE "sf_moderation_audit" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"action" text NOT NULL,
	"target_id" text NOT NULL,
	"created_at" bigint NOT NULL
);

CREATE TABLE "sf_social_blocks" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"target_id" text NOT NULL
);

CREATE UNIQUE INDEX "sf_blocks_user_target" ON "sf_social_blocks" ("user_id","target_id");
CREATE TABLE "sf_social_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"post_id" text NOT NULL,
	"user_id" text NOT NULL,
	"body" text NOT NULL,
	"created_at" bigint NOT NULL
);

CREATE TABLE "sf_social_likes" (
	"id" text PRIMARY KEY NOT NULL,
	"post_id" text NOT NULL,
	"user_id" text NOT NULL
);

CREATE UNIQUE INDEX "sf_likes_post_user" ON "sf_social_likes" ("post_id","user_id");
CREATE TABLE "sf_social_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"body" text NOT NULL,
	"workout" text,
	"audience" text DEFAULT 'friends' NOT NULL,
	"created_at" bigint NOT NULL
);

CREATE TABLE "sf_social_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"handle" text NOT NULL,
	"name" text NOT NULL,
	"role" text DEFAULT 'user' NOT NULL,
	"created_at" bigint NOT NULL
);

CREATE UNIQUE INDEX "sf_social_profiles_handle_unique" ON "sf_social_profiles" ("handle");
CREATE TABLE "sf_social_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"target_id" text NOT NULL,
	"target_type" text NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" bigint NOT NULL
);

ALTER TABLE public.sf_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_accounts FROM anon, authenticated;
GRANT ALL ON public.sf_accounts TO service_role;

ALTER TABLE public.sf_challenge_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_challenge_members FROM anon, authenticated;
GRANT ALL ON public.sf_challenge_members TO service_role;

ALTER TABLE public.sf_challenges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_challenges FROM anon, authenticated;
GRANT ALL ON public.sf_challenges TO service_role;

ALTER TABLE public.sf_coach_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_coach_requests FROM anon, authenticated;
GRANT ALL ON public.sf_coach_requests TO service_role;

ALTER TABLE public.sf_exercise_catalog ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_exercise_catalog FROM anon, authenticated;
GRANT ALL ON public.sf_exercise_catalog TO service_role;

ALTER TABLE public.sf_friendships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_friendships FROM anon, authenticated;
GRANT ALL ON public.sf_friendships TO service_role;

ALTER TABLE public.sf_moderation_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_moderation_audit FROM anon, authenticated;
GRANT ALL ON public.sf_moderation_audit TO service_role;

ALTER TABLE public.sf_social_blocks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_social_blocks FROM anon, authenticated;
GRANT ALL ON public.sf_social_blocks TO service_role;

ALTER TABLE public.sf_social_comments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_social_comments FROM anon, authenticated;
GRANT ALL ON public.sf_social_comments TO service_role;

ALTER TABLE public.sf_social_likes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_social_likes FROM anon, authenticated;
GRANT ALL ON public.sf_social_likes TO service_role;

ALTER TABLE public.sf_social_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_social_posts FROM anon, authenticated;
GRANT ALL ON public.sf_social_posts TO service_role;

ALTER TABLE public.sf_social_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_social_profiles FROM anon, authenticated;
GRANT ALL ON public.sf_social_profiles TO service_role;

ALTER TABLE public.sf_social_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sf_social_reports FROM anon, authenticated;
GRANT ALL ON public.sf_social_reports TO service_role;

CREATE POLICY sf_accounts_read_own ON public.sf_accounts FOR SELECT TO authenticated USING ((select auth.uid())::text=user_id);
GRANT SELECT ON public.sf_accounts TO authenticated;
CREATE INDEX sf_accounts_updated ON public.sf_accounts(updated_at);
CREATE INDEX sf_posts_owner_date ON public.sf_social_posts(user_id,created_at);
CREATE INDEX sf_friendships_from ON public.sf_friendships(from_id);
CREATE INDEX sf_friendships_to ON public.sf_friendships(to_id);
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('fitwars-media','fitwars-media',false,5000000,ARRAY['image/jpeg','image/png','image/webp']) ON CONFLICT(id) DO NOTHING;
CREATE FUNCTION public.sf_db_batch(statements jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE st jsonb; parts text[]; sql text; i integer; n integer; val jsonb; result jsonb; output jsonb:='[]'::jsonb; changes bigint;
BEGIN
 IF current_user <> 'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF jsonb_array_length(statements)>100 THEN RAISE EXCEPTION 'Too many statements'; END IF;
 FOR st IN SELECT * FROM jsonb_array_elements(statements) LOOP
  parts:=string_to_array(st->>'sql','?'); n:=coalesce(jsonb_array_length(st->'params'),0);
  IF array_length(parts,1)<>n+1 OR (st->>'sql')~';' THEN RAISE EXCEPTION 'Invalid statement'; END IF;
  sql:=parts[1];
  FOR i IN 1..n LOOP
   val:=st->'params'->(i-1);
   sql:=sql || CASE WHEN val='null'::jsonb THEN 'NULL' WHEN jsonb_typeof(val) IN ('number','boolean') THEN val::text ELSE quote_literal(val#>>'{}') END || parts[i+1];
  END LOOP;
  IF sql ~* '^SELECT' THEN
   EXECUTE 'SELECT coalesce(jsonb_agg(to_jsonb(x)),''[]''::jsonb) FROM ('||sql||') x' INTO result; changes:=0;
  ELSIF sql ~* '^(INSERT|UPDATE|DELETE)' THEN
   EXECUTE 'WITH x AS ('||sql||' RETURNING *) SELECT coalesce(jsonb_agg(to_jsonb(x)),''[]''::jsonb),count(*) FROM x' INTO result,changes;
  ELSE RAISE EXCEPTION 'Invalid statement'; END IF;
  output:=output||jsonb_build_array(jsonb_build_object('results',result,'changes',changes));
 END LOOP;
 RETURN output;
END $$;
REVOKE ALL ON FUNCTION public.sf_db_batch(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sf_db_batch(jsonb) TO service_role;
