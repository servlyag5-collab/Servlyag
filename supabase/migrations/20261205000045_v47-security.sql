-- Servly AG v47: security fixes from the security check (owner's OK, 2026-12-05). Run AFTER v46.
--
--   1. Merchants can no longer switch a listing on or off themselves (services.active). The app never did this,
--      but someone calling the database directly could have used it to get around the plan's listing limit
--      (switch one off, add another, switch the first back on) or to undo a listing an admin hid.
--      Admins still use admin_set_listing_on / admin_hide_listing; deleting still uses delete_listing.
--   2. is_blocked_between now only answers for the two people in the chat, so nobody can ask whether
--      two other people have blocked each other. The chat and booking rules work exactly as before.
--   3. The monthly-charges job (servly-renewals) now sends a private key that only the database knows.
--      After this, deploy the new payment-renewals function: it refuses calls without the key.
--      (Order: run this file first, then deploy. Nothing breaks in between.)
--
-- Paste into Supabase > SQL Editor > Run.

begin;

-- 1. Listings: no on/off switch for merchants.
revoke update (active) on public.services from anon, authenticated;

-- 2. Blocks: only the people involved can ask.
create or replace function public.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and auth.uid() in (a, b)
     and exists (select 1 from public.blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

-- 3. Private keys for scheduled jobs. Only the database and the server functions can read them.
create table if not exists public.job_keys (
  name text primary key,
  key  text not null,
  created_at timestamptz not null default now()
);
alter table public.job_keys enable row level security;   -- no policies: the app can never read it
revoke all on public.job_keys from anon, authenticated;

insert into public.job_keys (name, key)
values ('renewals', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (name) do nothing;

-- Same daily job (10:00 UTC = 6:00 AM Antigua), now with the key.
select cron.schedule('servly-renewals', '0 10 * * *', $job$
  select net.http_post(
    url := 'https://uaeatlkrfbznabybawdi.supabase.co/functions/v1/payment-renewals',
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'x-servly-job', (select key from public.job_keys where name = 'renewals')),
    timeout_milliseconds := 60000)
$job$);

commit;

-- Check: should say false, true, true.
select has_column_privilege('authenticated', 'public.services', 'active', 'UPDATE') as merchants_can_switch_listings,
       exists (select 1 from public.job_keys where name = 'renewals') as job_key_made,
       (select command like '%x-servly-job%' from cron.job where jobname = 'servly-renewals') as job_sends_key;
