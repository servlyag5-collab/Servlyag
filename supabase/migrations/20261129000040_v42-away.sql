-- Servly AG v42: "On vacation / away" per listing (owner's choice, 2026-11-29).
-- A merchant can mark one listing as away (vacation, illness, repairs...) while their other listings carry on.
--
--   * services.away: the switch. services.away_back: optional "back on" date (Antigua date); on that day the
--     listing counts as back by itself. services.away_note: optional short note for customers (max 140).
--   * The listing STAYS visible in search, in its normal place (owner's choice). Customers see "Away": a tag on
--     Home cards, a banner on the listing page, "Away" instead of today's hours. Notes can still be sent.
--   * The plan keeps running: away never pauses billing and never frees a listing slot.
--
-- Paste into Supabase > SQL Editor > Run (after v41). Nothing changes until a merchant switches it on.

begin;

alter table public.services add column if not exists away boolean not null default false;
alter table public.services add column if not exists away_back date;
alter table public.services add column if not exists away_note text;
alter table public.services drop constraint if exists services_away_note_length;
alter table public.services add constraint services_away_note_length check (away_note is null or char_length(away_note) <= 140);
grant update (away, away_back, away_note) on public.services to authenticated;

commit;

-- Check: the new columns (no listing is away yet).
select count(*) filter (where away) as listings_away from public.services;
