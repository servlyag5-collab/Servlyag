// Apple App Store / Google Play subscriptions through RevenueCat (v48, docs/IN-APP-PURCHASE-PLAN.md).
// Plain functions only (no Deno or network), so the tests in __tests__/store.test.ts can run them.

export type Store = 'apple' | 'google';
export type Status = 'active' | 'cancelled' | 'billing_issue' | 'expired' | 'refunded';
export type Sub = {
  expires_date?: string | null;
  purchase_date?: string | null;
  store?: string | null;
  is_sandbox?: boolean | null;
  unsubscribe_detected_at?: string | null;
  billing_issues_detected_at?: string | null;
  refunded_at?: string | null;
  grace_period_expires_date?: string | null;
};
export type State = { product: string; store: Store; status: Status; willRenew: boolean; expires: string; sandbox: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** RevenueCat's store name -> ours (null = a store Servly doesn't sell in). */
export function storeOf(s: string | null | undefined): Store | null {
  const v = (s ?? '').toLowerCase();
  if (v === 'app_store' || v === 'mac_app_store') return 'apple';
  if (v === 'play_store') return 'google';
  return null;
}

/** The Servly account the purchase belongs to: the app logs in to RevenueCat with the Supabase user id. */
export function userIdOf(event: { app_user_id?: string; original_app_user_id?: string; aliases?: string[] }): string | null {
  const ids = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])];
  return ids.find((x): x is string => !!x && UUID.test(x)) ?? null;
}

/** Only Servly plan products count (servly_starter..., servly_growth..., servly_business...). */
export const isServlyProduct = (id: string) => /^servly_(starter|growth|business)/.test(id);

/**
 * What the merchant has right now, from RevenueCat's subscriber record (subscriber.subscriptions).
 * Takes the Servly subscription that ends last; null when there is none.
 */
export function currentState(subs: Record<string, Sub> | null | undefined, now = new Date()): State | null {
  let best: { id: string; s: Sub } | null = null;
  for (const [id, s] of Object.entries(subs ?? {})) {
    if (!isServlyProduct(id) || !s?.expires_date || !storeOf(s.store)) continue;
    if (!best || new Date(s.expires_date) > new Date(best.s.expires_date!)) best = { id, s };
  }
  if (!best) return null;
  const s = best.s;
  const ends = new Date(s.expires_date!);
  const grace = s.grace_period_expires_date ? new Date(s.grace_period_expires_date) : null;
  let status: Status;
  let expires = ends;
  if (s.refunded_at) status = 'refunded';
  else if (s.billing_issues_detected_at && grace && grace > now) { status = 'billing_issue'; expires = grace; }
  else if (ends <= now) status = 'expired';
  else if (s.billing_issues_detected_at) status = 'billing_issue';
  else if (s.unsubscribe_detected_at) status = 'cancelled';
  else status = 'active';
  return {
    product: best.id,
    store: storeOf(s.store)!,
    status,
    willRenew: status === 'active',
    expires: expires.toISOString(),
    sandbox: !!s.is_sandbox,
  };
}

/** Events that are a real charge, so a payments row (receipt list, Admin, daily brief) is written. */
export const CHARGE_EVENTS = ['INITIAL_PURCHASE', 'RENEWAL'];
