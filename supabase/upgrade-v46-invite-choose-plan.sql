-- Servly AG v46: Founding invite codes let the BUSINESS choose its plan (owner's choice, 2026-12-02). Run AFTER v45.
--
--   * A code now just means "free until <date>" (8 March 2027 by default). The owner no longer has to pick the plan:
--     Admin's plan choice "They choose" (the new default) leaves founding_invites.tier_id empty.
--   * On the Plan screen the business checks its code (check_invite), sees all three plans with "Free until ...",
--     ticks "Upgrade to bookings" if it wants it, and taps Start free trial (redeem_invite with the plan + bookings).
--   * Bookings are free during the trial for anyone who ticks it. Starter/Growth with bookings: the upgrade is also
--     saved as their choice (profiles.booking_requested), so their first payment after the trial includes it
--     (e.g. Starter 50 + bookings 25 = 75 XCD). They can untick it on the Plan screen before paying.
--   * Old codes that already name a plan still work as before (that plan, no choosing).
--   * When a code is used, the plan and bookings chosen are written on the code, so Admin's list shows them.
--
-- Paste into Supabase > SQL Editor > Run.

begin;

alter table public.founding_invites alter column tier_id drop not null;
alter table public.founding_invites alter column tier_id drop default;

-- Admin: make a code. p_tier empty/null = they choose.
create or replace function public.admin_create_invite(p_email text, p_tier text default null, p_booking boolean default false,
                                                      p_ends date default date '2027-03-08')
returns text language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(coalesce(p_email, ''))); c text; t text := nullif(trim(coalesce(p_tier, '')), '');
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please enter a valid email address.'; end if;
  if t is not null and not exists (select 1 from public.tiers where id = t) then raise exception 'Unknown plan.'; end if;
  if p_ends is null or p_ends <= (now() at time zone 'America/Antigua')::date
     or p_ends > (now() at time zone 'America/Antigua')::date + 365 then
    raise exception 'The trial must end between tomorrow and a year from now.';
  end if;
  delete from public.founding_invites where email = e and used_at is null;
  c := public.new_invite_code();
  insert into public.founding_invites (code, email, tier_id, booking, trial_ends, created_by)
  values (c, e, t, coalesce(p_booking, false), p_ends, auth.uid());
  return c;
end $$;

-- Admin: the codes, newest first. tier_name "They choose" until a business picks.
create or replace function public.admin_invites()
returns table (code text, email text, tier_name text, booking boolean, trial_ends date, created_at timestamptz,
               used_at timestamptz, used_by_name text)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return query
  select i.code, i.email, coalesce(t.name, 'They choose'), i.booking, i.trial_ends, i.created_at, i.used_at,
         coalesce(nullif(p.display_name, ''), nullif(p.screen_name, ''))
    from public.founding_invites i
    left join public.tiers t on t.id = i.tier_id
    left join public.profiles p on p.id = i.used_by
   order by i.created_at desc limit 200;
end $$;

-- The business checks its code (Plan screen) before choosing: same checks as redeeming, nothing is used up.
-- Returns the trial's last day and the plan when the code already names one (null = they choose).
create or replace function public.check_invite(p_code text)
returns table (trial_ends date, tier_id text, booking boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare i public.founding_invites; me text;
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  select * into i from public.founding_invites where code = upper(regexp_replace(trim(coalesce(p_code, '')), '\s+', '', 'g'));
  if not found then raise exception 'That code doesn''t exist. Check it and try again.'; end if;
  if i.used_at is not null then raise exception 'This code has already been used.'; end if;
  select lower(u.email) into me from auth.users u where u.id = auth.uid();
  if me is distinct from i.email then
    raise exception 'This code is for a different email address. Log in with the email the code was sent to.';
  end if;
  if i.trial_ends <= (now() at time zone 'America/Antigua')::date then raise exception 'This code has expired. Please ask Servly for a new one.'; end if;
  return query select i.trial_ends, i.tier_id, i.booking;
end $$;

-- Use the code: starts the free trial on the plan the business chose (or the code's own plan).
drop function if exists public.redeem_invite(text);
create or replace function public.redeem_invite(p_code text, p_tier text default null, p_booking boolean default null)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare i public.founding_invites; me text; days int; ends timestamptz; t public.tiers; with_booking boolean;
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  select * into i from public.founding_invites
   where code = upper(regexp_replace(trim(coalesce(p_code, '')), '\s+', '', 'g')) for update;
  if not found then raise exception 'That code doesn''t exist. Check it and try again.'; end if;
  if i.used_at is not null then raise exception 'This code has already been used.'; end if;
  select lower(u.email) into me from auth.users u where u.id = auth.uid();
  if me is distinct from i.email then
    raise exception 'This code is for a different email address. Log in with the email the code was sent to.';
  end if;
  days := i.trial_ends - (now() at time zone 'America/Antigua')::date;
  if days < 1 then raise exception 'This code has expired. Please ask Servly for a new one.'; end if;
  select * into t from public.tiers where id = coalesce(i.tier_id, nullif(trim(coalesce(p_tier, '')), ''));
  if not found then raise exception 'Please choose a plan.'; end if;
  with_booking := t.booking_included or (case when i.tier_id is not null then i.booking else coalesce(p_booking, false) end);
  ends := public.start_free_trial(auth.uid(), t.id, least(days, 365), with_booking, 'Founding invite ' || i.code, i.created_by);
  -- Starter/Growth with bookings: remember the upgrade for their first payment after the trial (plan + bookings).
  if with_booking and not t.booking_included then
    update public.profiles set booking_requested = true, requested_tier = t.id where id = auth.uid();
  end if;
  update public.founding_invites set used_at = now(), used_by = auth.uid(), tier_id = t.id, booking = with_booking where code = i.code;
  return ends;
end $$;

revoke all on function public.admin_create_invite(text, text, boolean, date) from public, anon;
revoke all on function public.check_invite(text) from public, anon;
revoke all on function public.redeem_invite(text, text, boolean) from public, anon;
grant execute on function public.admin_create_invite(text, text, boolean, date) to authenticated;
grant execute on function public.check_invite(text) to authenticated;
grant execute on function public.redeem_invite(text, text, boolean) to authenticated;

commit;

-- Check: codes waiting for a business to choose.
select count(*) filter (where tier_id is null and used_at is null) as waiting_they_choose, count(*) as all_codes from public.founding_invites;
