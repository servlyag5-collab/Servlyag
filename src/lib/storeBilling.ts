// Store billing (docs/IN-APP-PURCHASE-PLAN.md, owner approved 2026-12-09).
//
// STORE_APP: the iPhone / Android apps. Apple and Google don't allow prices, Pay buttons or any hint to pay on the
//   website there (Track A), so screens hide them when this is true. The website is never affected.
// IN_APP_BUYING: Track B switched on (EXPO_PUBLIC_IAP=on in .env / EAS): merchants buy the five plans through
//   Apple or Google, via RevenueCat. Off until the owner says (e.g. after a store rejects Track A).
import { Platform } from 'react-native';

export const STORE_APP = Platform.OS !== 'web';
export const IN_APP_BUYING = STORE_APP && process.env.EXPO_PUBLIC_IAP === 'on';

/** Product ids, created by the owner in App Store Connect and Play Console (same ids in both). */
export function productId(tier: string, booking: boolean): string {
  if (tier === 'premium') return 'servly_business_monthly';
  const name = tier === 'plus' ? 'growth' : 'starter';
  return `servly_${name}${booking ? '_bookings' : ''}_monthly`;
}
export const ALL_PRODUCTS = ['basic', 'plus'].flatMap((t) => [productId(t, false), productId(t, true)]).concat(productId('premium', false));

/** In-app buttons show only in the last 7 days of a free trial or of a website-paid month (store charges start today). */
export const BUY_WINDOW_DAYS = 7;
export function canBuyNow(endsAt: string | null | undefined, now = new Date()): boolean {
  if (!endsAt) return true;
  return new Date(endsAt).getTime() - now.getTime() <= BUY_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}

export type StoreSub = { store: 'apple' | 'google'; product_id: string; tier_id: string; booking: boolean; status: string;
  will_renew: boolean; expires_at: string | null };

/** "the App Store" / "Google Play" */
export const storeName = (s: 'apple' | 'google') => (s === 'apple' ? 'the App Store' : 'Google Play');

// ---- RevenueCat (only loaded in the phone apps with IN_APP_BUYING on) ----
type RC = typeof import('react-native-purchases').default;
let ready: Promise<RC> | null = null;
function rc(userId: string): Promise<RC> {
  if (!ready) {
    ready = (async () => {
      const Purchases = (await import('react-native-purchases')).default;
      const apiKey = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_RC_IOS_KEY : process.env.EXPO_PUBLIC_RC_ANDROID_KEY;
      if (!apiKey) throw new Error('In-app buying is not set up yet.');
      Purchases.configure({ apiKey, appUserID: userId });
      return Purchases;
    })();
    ready.catch(() => { ready = null; });
  }
  return ready.then(async (P) => {
    // The purchase must belong to this Servly account (Switch account can change it).
    if ((await P.getAppUserID()) !== userId) await P.logIn(userId);
    return P;
  });
}

export type StorePrice = { id: string; price: string };
/** The five products with the store's own price text (e.g. "$21.99"). */
export async function loadPrices(userId: string): Promise<Record<string, string>> {
  const P = await rc(userId);
  const list = await P.getProducts(ALL_PRODUCTS);
  return Object.fromEntries(list.map((p) => [p.identifier.split(':')[0], p.priceString]));
}

/** Buy (or switch to) a plan. Returns 'ok', 'cancelled' (they closed the store sheet) or an error message. */
export async function buyPlan(userId: string, product: string, current: StoreSub | null): Promise<string> {
  try {
    const P = await rc(userId);
    const [item] = await P.getProducts([product]);
    if (!item) return 'This plan is not available in the store right now.';
    // Moving between plans on Google needs the old product; Apple handles it inside the subscription group.
    const change = Platform.OS === 'android' && current && current.store === 'google' && current.status !== 'expired'
      ? { oldProductIdentifier: current.product_id } : null;
    await P.purchaseStoreProduct(item, change);
    return 'ok';
  } catch (e: any) {
    if (e?.userCancelled) return 'cancelled';
    return e?.message || 'The purchase did not go through.';
  }
}

export async function restore(userId: string): Promise<string> {
  try { await (await rc(userId)).restorePurchases(); return 'ok'; } catch (e: any) { return e?.message || 'Could not restore purchases.'; }
}
export async function manage(userId: string): Promise<void> {
  try { await (await rc(userId)).showManageSubscriptions(); } catch { /* the store page could not open */ }
}
