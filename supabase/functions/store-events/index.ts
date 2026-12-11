// Servly AG: Apple App Store / Google Play subscriptions (v48, docs/IN-APP-PURCHASE-PLAN.md).
//
// RevenueCat checks every purchase with Apple or Google, then POSTs an event here (its "webhook").
// This function never trusts the event alone: it asks RevenueCat for the merchant's CURRENT subscription
// and gives that to the database (store_sync), which sets the plan with the store's own dates.
// Real charges (first purchase, renewal) are also written to payments (store_record_payment).
//
// Secrets (Supabase > Edge Functions > Secrets), never pasted in chat:
//   RC_WEBHOOK_AUTH   the same text typed in RevenueCat > Integrations > Webhooks > Authorization header
//   RC_SECRET_KEY     RevenueCat > Project settings > API keys > a SECRET key (V1), starts with "sk_"
import { admin, json } from '../_shared/record.ts';
import { CHARGE_EVENTS, currentState, isServlyProduct, storeOf, userIdOf } from '../_shared/store.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const expected = Deno.env.get('RC_WEBHOOK_AUTH') ?? '';
  const got = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  // No secret set, or the wrong one: refuse (nobody else may change plans).
  if (!expected || got !== expected) return json({ error: 'Not allowed' }, 401);

  let body: { event?: Record<string, any> };
  try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const e = body.event ?? {};
  const type = String(e.type ?? '');
  console.log('store event', type, e.id, e.store, e.environment, e.product_id, e.app_user_id);
  if (type === 'TEST') return json({ ok: true, test: true });

  const user = userIdOf(e);
  if (!user) return json({ ok: true, skipped: 'no Servly account on this purchase' });
  const db = admin();

  // 1. A real charge: one payments row (amount in the store's currency, usually USD). Done once per transaction.
  const product = String(e.new_product_id ?? e.product_id ?? '');
  const store = storeOf(e.store);
  if (CHARGE_EVENTS.includes(type) && store && isServlyProduct(product)) {
    const { error } = await db.rpc('store_record_payment', {
      p_user: user, p_store: store, p_product: String(e.product_id ?? product),
      p_amount: Number(e.price_in_purchased_currency ?? e.price ?? 0), p_currency: String(e.currency ?? 'USD'),
      p_ref: e.transaction_id ? String(e.transaction_id) : null,
      p_at: e.purchased_at_ms ? new Date(Number(e.purchased_at_ms)).toISOString() : null,
    });
    if (error) { console.error('store_record_payment', error.message); return json({ error: 'database' }, 500); }
  }

  // 2. The merchant's subscription as it is right now, straight from RevenueCat.
  const key = Deno.env.get('RC_SECRET_KEY') ?? '';
  if (!key) { console.error('RC_SECRET_KEY missing'); return json({ error: 'not set up' }, 500); }
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(user)}`, {
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) { console.error('revenuecat', res.status, await res.text()); return json({ error: 'revenuecat' }, 502); }
  const info = await res.json();
  const now = currentState(info?.subscriber?.subscriptions);
  if (!now) return json({ ok: true, skipped: 'no Servly subscription' });

  const { data, error } = await db.rpc('store_sync', {
    p_user: user, p_store: now.store, p_product: now.product, p_status: now.status, p_will_renew: now.willRenew,
    p_expires: now.expires, p_env: now.sandbox ? 'sandbox' : 'production', p_event: type, p_event_id: e.id ? String(e.id) : null,
  });
  if (error) { console.error('store_sync', error.message); return json({ error: 'database' }, 500); }
  console.log('store_sync', user, data);
  // A 500 above makes RevenueCat try again later; 200 means done.
  return json({ ok: true, result: data });
});
