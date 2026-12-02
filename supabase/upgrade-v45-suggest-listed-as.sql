-- Servly AG v45: suggestions under the search box use "Listed as" names (owner's OK, 2026-12-01). Run AFTER v44.
-- Replaces only search_suggestions (from v43). Same rules as v43 otherwise (no favourites, 2 spots for the
-- highest plan, 1 shared spot, turns every 30 minutes).
--
-- Before: the business suggestions always used the account's main business name, so typing "hair" suggested
-- "Yonnie J photography" because that account has a hair listing listed as "Celebrity hair".
-- Now: a listing with a "Listed as" name is suggested on its own, under that name, and tapping it opens that
-- listing. The account's other listings (no "Listed as") are suggested together under the main business name,
-- as before (one listing = opens it, more = opens the business profile).
--
-- No tables, no data. Paste into Supabase > SQL Editor > Run.

create or replace function public.search_suggestions(p_q text)
returns table (kind text, label text, merchant_id uuid, service_id uuid)
language sql stable security invoker set search_path = public, extensions as $$
  with q as (
    select trim(public.search_norm(p_q)) as phrase,
           array(select w from regexp_split_to_table(lower(trim(coalesce(p_q, ''))), '[^[:alnum:]]+') w
                  where length(w) > 1) as words
  ),
  live as (select s.* from public.services s where s.active and not s.paused),
  -- Each listing under the name customers see on it: its "Listed as" name, or the main business name.
  named_listings as (
    select l.id, l.merchant_id, l.created_at, l.priority, l.title, l.tags,
           coalesce(nullif(trim(l.listed_as), ''), p.display_name) as shown,
           nullif(trim(l.listed_as), '') is not null as own_name
    from live l join public.profiles p on p.id = l.merchant_id
  ),
  biz as (
    select max(n.shown) as display_name, n.merchant_id as id,
           count(n.id) as n, (array_agg(n.id order by n.created_at))[1] as one,
           max(n.priority) as pr,
           public.search_turn((array_agg(n.id order by n.created_at))[1]) as turn,
           -- Their name was typed: most of it at the start of a word, or the whole name with a small mistake.
           (length(q.phrase) >= 4 and (
              (strpos(public.search_norm(max(n.shown)), ' ' || q.phrase) > 0
                 and length(q.phrase) * 2 >= length(trim(public.search_norm(max(n.shown)))))
              or similarity(trim(public.search_norm(max(n.shown))), q.phrase) >= 0.6)) as named,
           -- One of these listings has every typed word in its title or tags.
           bool_or(public.search_hits(public.search_norm(n.title) || public.search_norm(array_to_string(n.tags, ' ')), q.words) = cardinality(q.words)) as svc
    from named_listings n
    cross join q
    where cardinality(q.words) > 0 and coalesce(trim(n.shown), '') <> ''
    -- one entry per business name, and one per "Listed as" name
    group by n.merchant_id, n.own_name, case when n.own_name then lower(trim(n.shown)) end, q.phrase, q.words
    having public.search_hits(public.search_norm(max(n.shown)), q.words) = cardinality(q.words)
        or similarity(trim(public.search_norm(max(n.shown))), q.phrase) > 0.4
        or bool_or(public.search_hits(public.search_norm(n.title) || public.search_norm(array_to_string(n.tags, ' ')), q.words) = cardinality(q.words))
  ),
  -- The words are a service (another name offers it), not only a name: nobody goes first by name.
  plans as (select b.*, b.pr = max(b.pr) over () as top_plan, bool_or(b.svc and not b.named) over () as generic from biz b),
  ranked as (
    select x.*, row_number() over (partition by x.top_plan order by x.turn, x.id) as place
    from plans x
  ),
  svc as (
    select distinct on (lower(l.title)) l.title, similarity(lower(l.title), q.phrase) as sim, l.priority as pr
    from live l cross join q
    where cardinality(q.words) > 0
      and public.search_hits(public.search_norm(l.title) || public.search_norm(array_to_string(l.tags, ' ')), q.words) = cardinality(q.words)
    order by lower(l.title), l.priority desc
  )
  (select 'business'::text, r.display_name, r.id, case when r.n = 1 then r.one end
     from ranked r
     order by (r.named and not r.generic) desc,                 -- a real name search: that name first
              case when r.top_plan and r.place <= 2 then 0      -- 2 spots: the highest plan that matches
                   when not r.top_plan then 1                   -- 1 spot: everyone else, taking turns
                   else 2 end,                                  -- (more of the top plan if nobody else matches)
              r.turn, r.id
     limit 3)
  union all
  (select 'service'::text, s.title, null::uuid, null::uuid
     from svc s order by s.sim desc, s.pr desc limit 3);
$$;
grant execute on function public.search_suggestions(text) to anon, authenticated;

-- Check: "hair" should suggest "Celebrity hair", not the main business name.
select 'hair' as typed, string_agg(kind || ': ' || label, ' | ') as suggests from public.search_suggestions('hair')
union all select 'photography', string_agg(kind || ': ' || label, ' | ') from public.search_suggestions('photography')
union all select 'celebrity', string_agg(kind || ': ' || label, ' | ') from public.search_suggestions('celebrity');
