-- Servly AG v43: fairer business-name search (owner's rules, 2026-12-01). Run AFTER v42. Replaces
-- search_services and search_suggestions from v31 (keeps v31's turn-taking helpers). Never re-run v31 or older
-- search files after this.
--
-- What changes:
--   1. Each listing is matched by ITS OWN shown name: "Listed as" when it has one, else the business name.
--      (Before: "photography" found Yonnie J Photography's hair side business, listed as "Celebrity Hair".)
--   2. Typing most of a business's name no longer hides everyone else. The listings of that business show,
--      PLUS every listing whose title or tags match ("photography" shows all photographers).
--   3. A word that is only in a business's name no longer pulls in all its listings when other listings have
--      that word in their title or tags (a "Lawn" business's cake listing no longer shows for "lawn").
--      If NO listing has the words in its title or tags, the name still counts (typing "Yonnie" still works).
--   4. No favourites: a name match only goes FIRST when the words typed are really a name (no other business's
--      listing matches them as a service). "photography" = a service word: normal order (Business plan first,
--      then Growth, then Starter, everyone taking turns every 30 minutes). "Yonnie J Photography" or
--      "Sunshine Cakes" = a name: that business first.
--
-- No tables, no data. Paste into Supabase > SQL Editor > Run.

create or replace function public.search_services(p_q text default '', p_city text default '', p_village text default '')
returns setof public.services
language sql stable security invoker set search_path = public, extensions as $$
  with q as (
    select lower(trim(coalesce(p_city, ''))) as c,
           lower(trim(coalesce(p_village, ''))) as v,
           trim(public.search_norm(p_q)) as phrase,
           array(select w from regexp_split_to_table(lower(trim(coalesce(p_q, ''))), '[^[:alnum:]]+') w
                  where length(w) > 1) as words
  ),
  b as (
    select s.id, q.words, q.phrase,
           cardinality(q.words) as need,
           -- The name customers see on this listing: "Listed as" if set, else the business name.
           public.search_norm(coalesce(nullif(trim(s.listed_as), ''), p.display_name)) as name_h,
           public.search_norm(s.title) as title_h,
           public.search_norm(array_to_string(s.tags, ' ')) as tag_h,
           public.search_norm(s.description) as desc_h,
           trim(public.search_norm(coalesce(nullif(trim(s.listed_as), ''), p.display_name))) as name_t
    from public.services s
    cross join q
    left join public.profiles p on p.id = s.merchant_id
    where s.active and not s.paused
      and (q.c = '' or strpos(lower(s.city), q.c) > 0 or similarity(lower(s.city), q.c) > 0.4)
      and (q.v = '' or strpos(lower(coalesce(s.village, '')), q.v) > 0 or similarity(lower(coalesce(s.village, '')), q.v) > 0.4)
  ),
  m as (
    select b.id, b.need,
           public.search_hits(b.title_h || b.tag_h, b.words) as hits_svc,                       -- title and tags
           public.search_hits(b.name_h || b.title_h || b.tag_h, b.words) as hits_main,          -- + its name
           public.search_hits(b.name_h || b.title_h || b.tag_h || b.desc_h, b.words) as hits_all,
           -- Most of the listing's name typed (at the start of a word in it), or the whole name with a small mistake.
           (b.need > 0 and length(b.phrase) >= 4 and (
              (strpos(b.name_h, ' ' || b.phrase) > 0 and (length(b.phrase) * 2 >= length(b.name_t) or (cardinality(b.words) >= 2 and length(b.phrase) >= 6)))
              or similarity(b.name_t, b.phrase) >= 0.6)) as name_match
    from b
  ),
  f as (
    select m.*,
           bool_or(m.name_match or (m.need > 0 and m.hits_svc = m.need)) over () as any_svc,
           bool_or(m.need > 0 and m.hits_main = m.need) over () as any_main,
           bool_or(m.need > 0 and m.hits_all = m.need) over () as any_all,
           -- Some listing that is NOT a name match has every typed word as a service: the words are a service, not a name.
           bool_or(not m.name_match and m.need > 0 and m.hits_svc = m.need) over () as generic
    from m
  )
  select s.* from public.services s
  join f on f.id = s.id
  where f.need = 0                                                            -- nothing typed: everything
     or f.name_match                                                          -- the listing's name was typed
     or (f.hits_svc = f.need)                                                 -- every word in title or tags
     or (not f.any_svc and f.hits_main = f.need)                              -- else every word in name, title or tags
     or (not f.any_svc and not f.any_main and f.hits_all = f.need)            -- else every word anywhere
     or (not f.any_svc and not f.any_main and not f.any_all and f.hits_all > 0) -- else any word
  order by (f.name_match and not f.generic) desc,  -- a real name search: that business first
           s.priority desc,                         -- then Business, Growth, Starter
           public.search_turn(s.id),                -- then taking turns, changing every 30 minutes
           s.id;                                    -- (fixed order inside a half hour, so paging never repeats or skips)
$$;

create or replace function public.search_suggestions(p_q text)
returns table (kind text, label text, merchant_id uuid, service_id uuid)
language sql stable security invoker set search_path = public, extensions as $$
  with q as (
    select trim(public.search_norm(p_q)) as phrase,
           array(select w from regexp_split_to_table(lower(trim(coalesce(p_q, ''))), '[^[:alnum:]]+') w
                  where length(w) > 1) as words
  ),
  live as (select s.* from public.services s where s.active and not s.paused),
  biz as (
    select p.id, p.display_name,
           count(l.id) as n, (array_agg(l.id order by l.created_at))[1] as one,
           max(l.priority) as pr,
           public.search_turn(p.id) as turn,
           -- Their name was typed: most of it at the start of a word, or the whole name with a small mistake.
           (length(q.phrase) >= 4 and (
              (strpos(public.search_norm(p.display_name), ' ' || q.phrase) > 0
                 and length(q.phrase) * 2 >= length(trim(public.search_norm(p.display_name))))
              or similarity(trim(public.search_norm(p.display_name)), q.phrase) >= 0.6)) as named,
           -- One of their listings has every typed word in its title or tags.
           bool_or(public.search_hits(public.search_norm(l.title) || public.search_norm(array_to_string(l.tags, ' ')), q.words) = cardinality(q.words)) as svc
    from public.profiles p
    join live l on l.merchant_id = p.id
    cross join q
    where cardinality(q.words) > 0 and coalesce(trim(p.display_name), '') <> ''
    group by p.id, p.display_name, q.phrase, q.words
    having public.search_hits(public.search_norm(p.display_name), q.words) = cardinality(q.words)
        or similarity(trim(public.search_norm(p.display_name)), q.phrase) > 0.4
        or bool_or(public.search_hits(public.search_norm(l.title) || public.search_norm(array_to_string(l.tags, ' ')), q.words) = cardinality(q.words))
  ),
  -- The words are a service (another business offers it), not only a name: no business goes first by name.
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
     order by (r.named and not r.generic) desc,                 -- a real name search: that business first
              case when r.top_plan and r.place <= 2 then 0      -- 2 spots: the highest plan that matches
                   when not r.top_plan then 1                   -- 1 spot: everyone else, taking turns
                   else 2 end,                                  -- (more of the top plan if nobody else matches)
              r.turn, r.id
     limit 3)
  union all
  (select 'service'::text, s.title, null::uuid, null::uuid
     from svc s order by s.sim desc, s.pr desc limit 3);
$$;
grant execute on function public.search_services(text, text, text) to anon, authenticated;
grant execute on function public.search_suggestions(text) to anon, authenticated;

-- Check: each line shows what that search finds now (in this half hour's order).
select 'photography' as typed, string_agg(title, ' | ') as finds from public.search_services('photography')
union all select 'hair', string_agg(title, ' | ') from public.search_services('hair')
union all select 'suggestions for "photography"', string_agg(kind || ': ' || label, ' | ') from public.search_suggestions('photography');
