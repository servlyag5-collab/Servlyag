-- Servly AG: daily operations check (READ ONLY: these queries only look, they never change anything).
-- Used by the morning brief through the read-only Supabase connection (supabase-servly-readonly).
-- Run each numbered query on its own. Times are Antigua time (UTC-4) where it matters.
-- Never select phone numbers, emails or card details here: names, listing titles and text are enough.

-- 1. Open support tickets (oldest first): who, topic, what they wrote, how long ago.
select t.created_at, coalesce(p.display_name, p.screen_name, 'Someone') as who, t.topic, t.subject,
       left(t.body, 400) as message, round(extract(epoch from now() - t.created_at) / 3600) as hours_waiting
from public.support_tickets t left join public.profiles p on p.id = t.user_id
where t.status = 'open' order by t.created_at;

-- 2. Open reports (oldest first): what was reported, why, and what it points at.
select r.created_at, r.target_type, r.reason, left(r.details, 300) as details,
       case r.target_type
         when 'listing' then (select title from public.services where id = r.target_id)
         when 'review'  then (select left(coalesce(comment, ''), 200) || ' (' || rating || ' stars)' from public.reviews where id = r.target_id)
         when 'user'    then (select coalesce(display_name, screen_name) from public.profiles where id = r.target_id)
       end as reported_item
from public.reports r where r.status = 'open' order by r.created_at;

-- 3. Customers waiting more than 24 hours for a business to answer (last message came from the customer).
select c.last_message_at, s.title as listing, coalesce(m.display_name, 'Business') as business,
       left(c.last_message, 120) as last_message, round(extract(epoch from now() - c.last_message_at) / 3600) as hours_waiting
from public.conversations c
join public.services s on s.id = c.service_id
join public.profiles m on m.id = c.merchant_id
where c.last_message_at < now() - interval '24 hours' and c.last_message_at > now() - interval '7 days'
  and (select sender_id from public.messages where conversation_id = c.id order by created_at desc limit 1) = c.customer_id
order by c.last_message_at;

-- 4. Monthly charges that failed, stopped, or are stuck on "charging" (stuck rows block that merchant's renewals).
select rc.due_at, coalesce(p.display_name, 'Merchant') as merchant, rc.tier_id, rc.amount, rc.status, rc.attempts,
       rc.last_attempt_at, rc.reason_code, left(rc.message, 160) as message
from public.renewal_charges rc left join public.profiles p on p.id = rc.merchant_id
where (rc.status in ('failed', 'stopped') and rc.created_at > now() - interval '14 days')
   or (rc.status = 'charging' and rc.last_attempt_at < now() - interval '2 hours')
order by rc.due_at desc;

-- 5. Payments started in the last 3 days but not finished (reached the payment page and stopped, or declined).
select po.created_at, coalesce(p.display_name, p.screen_name, 'Someone') as who, po.tier_id, po.booking, po.amount,
       po.status, po.decision, po.reason_code
from public.payment_orders po left join public.profiles p on p.id = po.merchant_id
where po.status <> 'paid' and po.created_at > now() - interval '3 days'
order by po.created_at desc;

-- 6. Plans ending in the next 3 days without auto-pay, and free trials ending in the next 7 days.
select 'plan ends' as what, p.plan_expires_at as ends, coalesce(p.display_name, p.screen_name) as merchant, p.tier_id
from public.profiles p
where p.plan_expires_at between now() and now() + interval '3 days' and not coalesce(p.auto_pay, false)
union all
select 'trial ends', f.ends_at, coalesce(p.display_name, p.screen_name), p.tier_id
from public.free_trials f join public.profiles p on p.id = f.merchant_id
where f.ends_at between now() and now() + interval '7 days'
order by ends;

-- 7. New businesses and listings in the last 24 hours, for a quick quality check (tags, photos, price, words).
select s.created_at, coalesce(p.display_name, 'Business') as business, s.title, s.price, s.price_from,
       array_to_string(s.tags, ', ') as tags, coalesce(array_length(s.photos, 1), 0) as photos, left(s.description, 300) as description
from public.services s join public.profiles p on p.id = s.merchant_id
where s.created_at > now() - interval '24 hours' and s.deleted_at is null
order by s.created_at;

-- 8. Today's bookings (Antigua day) and bookings still waiting for the customer to confirm.
select b.starts_at, s.title as listing, b.status, b.reminders_sent
from public.bookings b join public.services s on s.id = b.service_id
where (b.starts_at >= date_trunc('day', now() - interval '4 hours') + interval '4 hours'
       and b.starts_at <  date_trunc('day', now() - interval '4 hours') + interval '28 hours')
   or (b.status = 'pending' and b.starts_at > now())
order by b.starts_at;

-- 9. MONDAYS ONLY: searches with nothing found, and top searches, last 7 days.
select q as words, count(*) as times from public.search_log
where results = 0 and created_at > now() - interval '7 days' and q <> '' group by q order by times desc limit 10;
select q as words, count(*) as times from public.search_log
where created_at > now() - interval '7 days' and q <> '' group by q order by times desc limit 10;

-- 10. MONDAYS ONLY: listings with no messages in 30 days (live listings only).
select s.title, coalesce(p.display_name, 'Business') as business, s.created_at
from public.services s join public.profiles p on p.id = s.merchant_id
where s.active and not s.paused and s.deleted_at is null and p.plan_expires_at > now()
  and not exists (select 1 from public.conversations c where c.service_id = s.id and c.last_message_at > now() - interval '30 days')
order by s.created_at;
