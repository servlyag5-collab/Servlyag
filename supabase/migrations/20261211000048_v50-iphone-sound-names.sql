-- Servly AG v50: iPhone sound files renamed to messages_ios.wav / updates_ios.wav (2026-12-11).
-- Android does not allow two sound files with the same name (messages.mp3 and messages.wav), which stopped the
-- Android build. Only send_push changes (same as v49 apart from the two file names). No table changes. Replaces v49.

create or replace function public.send_push(p_user uuid, p_title text, p_body text, p_url text, p_channel text default 'updates')
returns void language plpgsql security definer set search_path = public, extensions as $$
declare msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object('to', token, 'title', p_title, 'body', p_body,
                                      'sound', case when coalesce(p_channel, 'updates') = 'messages' then 'messages_ios.wav' else 'updates_ios.wav' end,
                                      'priority', 'high', 'channelId', coalesce(p_channel, 'updates'),
                                      'data', jsonb_build_object('url', p_url)))
    into msgs from public.push_tokens where user_id = p_user;
  if msgs is null then return; end if;
  perform net.http_post(url := 'https://exp.host/--/api/v2/push/send', body := msgs,
                        headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb);
exception when others then
  null;   -- a failed notification must never stop a message or booking
end $$;
revoke all on function public.send_push(uuid, text, text, text, text) from public, anon, authenticated;

-- Check: should show messages_ios.wav
select case when pg_get_functiondef('public.send_push(uuid,text,text,text,text)'::regprocedure) like '%messages_ios.wav%'
            then 'messages_ios.wav' else 'NOT UPDATED' end as iphone_sounds;
