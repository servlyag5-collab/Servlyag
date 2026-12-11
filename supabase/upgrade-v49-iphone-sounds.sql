-- Servly AG v49: iPhones play the two Servly notification sounds (2026-12-11).
-- Android picks the sound from the notification channel (v34). iPhones have no channels: each push names its
-- sound file. The iPhone app (from the store builds on) contains assets/sounds/messages.wav and updates.wav.
-- iPhones with an older build, or without the file, play the normal sound instead: nothing breaks.
-- Only send_push changes (same as v34 apart from 'sound'). No table changes. Safe to run any time.

create or replace function public.send_push(p_user uuid, p_title text, p_body text, p_url text, p_channel text default 'updates')
returns void language plpgsql security definer set search_path = public, extensions as $$
declare msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object('to', token, 'title', p_title, 'body', p_body,
                                      'sound', case when coalesce(p_channel, 'updates') = 'messages' then 'messages.wav' else 'updates.wav' end,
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

-- Check: should show messages.wav
select case when pg_get_functiondef('public.send_push(uuid,text,text,text,text)'::regprocedure) like '%messages.wav%'
            then 'messages.wav' else 'NOT UPDATED' end as iphone_sounds;
