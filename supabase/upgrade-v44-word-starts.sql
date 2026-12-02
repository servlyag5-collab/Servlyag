-- Servly AG v44: typed words match at the START of a word (owner's OK, 2026-12-01). Run AFTER v43.
-- Changes only the word helper search_word_found (search_services and search_suggestions from v43 use it).
--
-- Before: words of 4+ letters matched ANYWHERE inside a word, so "hair" found "cHAIRs" (tent rentals).
-- Now:
--   * Words match at the start of a word: "hair" finds hair, haircut, hairdresser; not chairs.
--     Word roots still work: "cleaner", "cleaning" -> "clean" finds cleaning, cleaners.
--   * Long roots (6+ letters) still match inside a word too, for joined-up words ("photograph" in "weddingphotography").
--   * Spelling mistakes are still forgiven for 4+ letter words, as before.
--
-- No tables, no data. Paste into Supabase > SQL Editor > Run.

create or replace function public.search_word_found(hay text, typed text) returns boolean
language sql immutable set search_path = public, extensions as $$
  with w as (select public.search_stem(typed) as root)
  select case when length(w.root) >= 6 then strpos(hay, w.root) > 0   -- long: anywhere
              else strpos(hay, ' ' || w.root) > 0                     -- otherwise: start of a word
         end
      or (length(typed) >= 4 and exists (                              -- spelling mistakes
            select 1 from regexp_split_to_table(trim(hay), ' ') x
             where similarity(x, typed) > 0.45 or similarity(x, w.root) > 0.45))
  from w;
$$;

-- Check: "hair" should no longer find the tent rentals; "clean" and "photo" still work.
select 'hair' as typed, string_agg(title, ' | ') as finds from public.search_services('hair')
union all select 'cleaning', string_agg(title, ' | ') from public.search_services('cleaning')
union all select 'photo', string_agg(title, ' | ') from public.search_services('photo');
