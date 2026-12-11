-- Servly AG v48: Apple App Store and Google Play subscriptions (Track B of docs/IN-APP-PURCHASE-PLAN.md).
-- Owner approved 2026-12-09. Run AFTER v47. Safe to run more than once.
--
-- What it does, in plain English:
--   * store_subscriptions: one row per merchant who pays through Apple or Google (which plan, renewing or not,
--     when it ends). Merchants can read their own row; only the server (store-events function) writes.
--   * store_sync(): the server calls it every time RevenueCat reports a change. It sets the plan from the
--     store's own dates (no "+1 month"), switches website automatic payments OFF so nobody pays twice, and
--     ends the plan at once after a refund.
--   * store_record_payment(): one payments row per store charge (provider apple/google, amount in the store's
--     currency, usually USD), so receipts, Admin and the daily brief see it.
--   * merchant_has_booking / booking_source: a store subscription "with bookings" counts while it runs.
--   * plan_expiry_reminders: store payers whose plan renews get "renews through the App Store / Google Play".
-- Website payments, promo codes, ABST, trials and invites are NOT changed.

create table if not exists public.store_subscriptions (
  merchant_id   uuid primary key references public.profiles(id) on delete cascade,
  store         text not null check (store in ('apple', 'google')),
  product_id    text not null,
  tier_id       text references public.tiers(id),
  booking       boolean not null default false,
  status        text not null check (status in ('active', 'cancelled', 'billing_issue', 'expired', 'refunded')),
  will_renew    boolean not null default true,
  expires_at    timestamptz,
  environment   text not null default 'production',
  last_event    text,
  last_event_id text,
  updated_at    timestamptz not null default now()
);
alter table public.store_subscriptions enable row level security;
drop policy if exists "own store subscription" on public.store_subscriptions;
create policy "own store subscription" on public.store_subscriptions for select to authenticated
  using (merchant_id = auth.uid() or public.is_admin());
revoke insert, update, delete on public.store_subscriptions from anon, authenticated;

-- Product id -> plan. Product ids (App Store Connect and Play Console, created by the owner):
--   servly_starter_monthly, servly_starter_bookings_monthly, servly_growth_monthly,
--   servly_growth_bookings_monthly, servly_business_monthly
-- Google ids can arrive as "servly_growth_monthly:base-plan", so only the start is compared.
create or replace function public.store_product_plan(p_product text, out tier text, out booking boolean)
language sql immutable set search_path = public as $$
  select case when p_product like 'servly_business%' then 'premium'
              when p_product like 'servly_growth%' then 'plus'
              when p_product like 'servly_starter%' then 'basic' end,
         p_product like '%_bookings%';
$$;
revoke all on function public.store_product_plan(text) from public, anon, authenticated;

create or replace function public.store_sync(p_user uuid, p_store text, p_product text, p_status text,
                                             p_will_renew boolean, p_expires timestamptz, p_env text,
                                             p_event text, p_event_id text)
returns text language plpgsql security definer set search_path = public as $$
declare pl record; pr public.profiles; cur public.store_subscriptions; t public.tiers; had boolean; want boolean;
begin
  select * into pr from public.profiles where id = p_user for update;
  if not found then return 'unknown merchant'; end if;
  select * into pl from public.store_product_plan(p_product);
  if pl.tier is null then return 'unknown product ' || p_product; end if;
  select * into t from public.tiers where id = pl.tier;
  select * into cur from public.store_subscriptions where merchant_id = p_user;
  had := found;
  if had and p_event_id is not null and cur.last_event_id = p_event_id then return 'already seen'; end if;
  want := pl.booking and not t.booking_included;

  insert into public.store_subscriptions as s (merchant_id, store, product_id, tier_id, booking, status, will_renew,
                                               expires_at, environment, last_event, last_event_id, updated_at)
  values (p_user, p_store, p_product, pl.tier, want, p_status, p_will_renew, p_expires, coalesce(p_env, 'production'),
          p_event, p_event_id, now())
  on conflict (merchant_id) do update
    set store = excluded.store, product_id = excluded.product_id, tier_id = excluded.tier_id, booking = excluded.booking,
        status = excluded.status, will_renew = excluded.will_renew, expires_at = excluded.expires_at,
        environment = excluded.environment, last_event = excluded.last_event, last_event_id = excluded.last_event_id,
        updated_at = now();

  if p_status = 'refunded' then
    -- Apple or Google gave the money back: the plan ends now (like Admin turning it off).
    update public.profiles set plan_expires_at = least(coalesce(plan_expires_at, now()), now()) where id = p_user;
    return 'refunded';
  end if;

  if p_status in ('active', 'cancelled', 'billing_issue') and p_expires > now() then
    -- Plan or bookings changed (first purchase, or the store switched the product): same rules as the website.
    if pr.tier_id is distinct from pl.tier or not had or cur.booking is distinct from want or cur.status in ('expired', 'refunded') then
      perform public.apply_plan_change(p_user, pl.tier, want);
    end if;
    -- The store decides the dates. Website automatic payments go OFF so the card isn't charged as well.
    update public.profiles
       set plan_expires_at = p_expires, requested_tier = null, next_tier = null, next_tier_at = null,
           next_booking = false, booking_requested = false, auto_pay = false
     where id = p_user;
    return 'plan ' || pl.tier || ' until ' || p_expires;
  end if;
  return 'saved ' || p_status;
end $$;
revoke all on function public.store_sync(uuid, text, text, text, boolean, timestamptz, text, text, text) from public, anon, authenticated;
grant execute on function public.store_sync(uuid, text, text, text, boolean, timestamptz, text, text, text) to service_role;

create or replace function public.store_record_payment(p_user uuid, p_store text, p_product text, p_amount numeric,
                                                       p_currency text, p_ref text, p_at timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare pl record; t public.tiers;
begin
  if p_ref is not null and exists (select 1 from public.payments where provider = p_store and provider_ref = p_ref) then return; end if;
  select * into pl from public.store_product_plan(p_product);
  if pl.tier is null or not exists (select 1 from public.profiles where id = p_user) then return; end if;
  select * into t from public.tiers where id = pl.tier;
  insert into public.payments (merchant_id, tier_id, amount, currency, booking_addon, provider, provider_ref, paid_at)
  values (p_user, pl.tier, coalesce(p_amount, 0), upper(coalesce(p_currency, 'USD')), pl.booking and not t.booking_included,
          p_store, p_ref, coalesce(p_at, now()));
end $$;
revoke all on function public.store_record_payment(uuid, text, text, numeric, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.store_record_payment(uuid, text, text, numeric, text, text, timestamptz) to service_role;

-- Bookings: same as v28, but store payments count through the running subscription (so a refund or a move to a
-- plan without bookings stops them at once) instead of "a payment in the last 32 days".
create or replace function public.merchant_has_booking(p_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p join public.tiers t on t.id = p.tier_id
                 where p.id = p_uid and t.booking_included and p.plan_expires_at > now())
      or exists (select 1 from public.payments where merchant_id = p_uid and booking_addon and provider not in ('apple', 'google')
                   and paid_at > now() - interval '32 days')
      or exists (select 1 from public.store_subscriptions s where s.merchant_id = p_uid and s.booking
                   and s.status in ('active', 'cancelled', 'billing_issue') and s.expires_at > now())
      or exists (select 1 from public.free_trials where merchant_id = p_uid and booking and ends_at > now())
      or exists (select 1 from public.profiles where id = p_uid and free_booking_until > now());
$$;
revoke all on function public.merchant_has_booking(uuid) from public, anon, authenticated;

create or replace function public.booking_source(p_uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from public.profiles p join public.tiers t on t.id = p.tier_id
                 where p.id = p_uid and t.booking_included and p.plan_expires_at > now()) then 'business'
    when exists (select 1 from public.payments where merchant_id = p_uid and booking_addon and provider not in ('apple', 'google')
                   and paid_at > now() - interval '32 days') then 'paid'
    when exists (select 1 from public.store_subscriptions s where s.merchant_id = p_uid and s.booking
                   and s.status in ('active', 'cancelled', 'billing_issue') and s.expires_at > now()) then 'paid'
    when exists (select 1 from public.free_trials where merchant_id = p_uid and booking and ends_at > now()) then 'trial'
    when exists (select 1 from public.profiles where id = p_uid and free_booking_until > now()) then 'free'
  end;
$$;
revoke all on function public.booking_source(uuid) from public, anon, authenticated;

-- Plan-ending reminders (same as v33) with one more case: a store subscription that will renew.
create or replace function public.plan_expiry_reminders() returns void
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  for p in select pr.id, pr.plan_expires_at,
                  exists (select 1 from public.free_trials f where f.merchant_id = pr.id and f.ends_at = pr.plan_expires_at) as trial,
                  (pr.auto_pay and exists (select 1 from public.billing_cards b where b.merchant_id = pr.id)) as auto,
                  (select s.store from public.store_subscriptions s
                    where s.merchant_id = pr.id and s.will_renew and s.status = 'active' and s.expires_at >= pr.plan_expires_at) as store
           from public.profiles pr
           where pr.plan_expires_at > now() + interval '2 days' and pr.plan_expires_at <= now() + interval '3 days'
             and not exists (select 1 from public.renewal_charges c where c.merchant_id = pr.id and c.status in ('charging', 'failed'))
  loop
    if p.store is not null then
      perform public.send_push(p.id, 'Your Servly plan renews soon',
        'Your plan renews on ' || to_char(p.plan_expires_at at time zone 'America/Antigua', 'FMDay FMDD FMMonth') ||
        ' through ' || case when p.store = 'apple' then 'the App Store' else 'Google Play' end ||
        '. You can manage it on your Plan screen.', '/plan');
    elsif p.auto then
      perform public.send_push(p.id, 'Your Servly plan renews soon',
        'Your plan renews on ' || to_char(p.plan_expires_at at time zone 'America/Antigua', 'FMDay FMDD FMMonth') ||
        ' and your saved card will be charged. You can turn automatic payments off on your Account page.', '/account');
    elsif p.trial then
      perform public.send_push(p.id, 'Your Servly free trial ends soon',
        'Your free trial ends on ' || to_char(p.plan_expires_at at time zone 'America/Antigua', 'FMDay FMDD FMMonth') ||
        '. Choose a plan to keep your listings visible to customers.', '/plan');
    else
      perform public.send_push(p.id, 'Your Servly plan ends soon',
        'Your plan ends on ' || to_char(p.plan_expires_at at time zone 'America/Antigua', 'FMDay FMDD FMMonth') ||
        '. Renew to keep your listings visible to customers.', '/plan');
    end if;
  end loop;
end $$;
revoke all on function public.plan_expiry_reminders() from public, anon, authenticated;

-- Check: the new table and functions are there.
select (select count(*) from public.store_subscriptions) as store_subscriptions,
       to_regprocedure('public.store_sync(uuid,text,text,text,boolean,timestamptz,text,text,text)') is not null as store_sync_ok,
       to_regprocedure('public.store_record_payment(uuid,text,text,numeric,text,text,timestamptz)') is not null as record_ok;
