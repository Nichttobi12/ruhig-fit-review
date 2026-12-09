-- Remove expired trash even when the owner does not open the app.
-- Other account fields and live/history sessions remain untouched.
create extension if not exists pg_cron;
create or replace function public.sf_purge_expired_training_trash()
returns bigint language plpgsql security definer set search_path = '' as $$
declare removed_accounts bigint;
begin
 with candidates as (
  select user_id, data::jsonb as doc from public.sf_accounts
  where jsonb_typeof(data::jsonb->'deletedTrainings') = 'array'
 ), cleaned as (
  select user_id, doc, coalesce((select jsonb_agg(entry order by ord)
   from jsonb_array_elements(doc->'deletedTrainings') with ordinality as t(entry,ord)
   where case when jsonb_typeof(entry->'deletedAt')='number'
    then (entry->>'deletedAt')::numeric else 0 end
    > extract(epoch from (now()-interval '30 days'))*1000), '[]'::jsonb) as remaining
  from candidates
 )
 update public.sf_accounts a
 set data=jsonb_set(c.doc,'{deletedTrainings}',c.remaining)::text,
     revision=a.revision+1, updated_at=(extract(epoch from now())*1000)::bigint
 from cleaned c where a.user_id=c.user_id and c.remaining<>c.doc->'deletedTrainings';
 get diagnostics removed_accounts = row_count;
 return removed_accounts;
end;
$$;
revoke all on function public.sf_purge_expired_training_trash() from public,anon,authenticated;
grant execute on function public.sf_purge_expired_training_trash() to service_role;
do $$ begin
 if not exists(select 1 from cron.job where jobname='fitwars-expire-training-trash') then
  perform cron.schedule('fitwars-expire-training-trash','*/15 * * * *','select public.sf_purge_expired_training_trash();');
 end if;
end $$;
