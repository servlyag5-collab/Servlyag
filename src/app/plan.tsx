import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlagFrame } from '../components/FlagFrame';
import { KeepListings, type KeepItem } from '../components/KeepListings';
import { PaymentNotice } from '../components/PaymentNotice';
import { FoundingWelcome, InviteCode, type ReadyInvite } from '../components/InviteCode';
import { bookingDay } from '../lib/bookings';
import { WideSplit } from '../components/WideSplit';
import { TopBar } from '../components/Menu';
import { cleanCode, forgetInvite, rememberInvite } from '../lib/invite';
import { supabase } from '../lib/supabase';
import { myTrialEnd, planStatus } from '../lib/trial';
import { ratePct, useAbst } from '../lib/abst';
import { colors, ui } from '../lib/theme';
import { PinLoader } from '../components/PinLoader';
import { BUY_WINDOW_DAYS, IN_APP_BUYING, STORE_APP, buyPlan, canBuyNow, loadPrices, manage, productId, restore, storeName,
  type StoreSub } from '../lib/storeBilling';

type T = { id: string; name: string; monthly_price: number; max_services: number | null; priority_rank: number; booking_included: boolean };
const FEATURED = 'plus'; // Growth: shown with the flag frame and a "Most popular" badge
type Me = { id: string; tier_id: string; plan_expires_at: string | null; requested_tier: string | null; booking_requested: boolean };
// A move to a smaller plan waiting for the paid month to end (my_plan_change, v20).
type Change = { next_tier: string | null; next_tier_name: string | null; next_tier_at: string | null; keep_listings: string[] };

export default function Plan() {
  // next = 'offer' when coming from Offer a service; payment/order = back from the card payment page.
  const { next, payment, order, code } = useLocalSearchParams<{ next?: string; payment?: string; order?: string; code?: string }>();
  // Founding invite link (servly-founders.netlify.app/plan?code=SRV-XXXX): fill in the code, and remember it on
  // this device in case they still have to sign up and confirm their email first.
  const invite = cleanCode(code);
  useEffect(() => { if (invite) rememberInvite(invite); }, [invite]);
  // Signing up or logging in on top of this screen: load the plan again.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === 'SIGNED_IN') setReload((n) => n + 1); });
    return () => data.subscription.unsubscribe();
  }, []);
  const [reload, setReload] = useState(0);
  const abst = useAbst(); // ABST (v37): shown as "+ ABST 17%" while switched on
  const [tiers, setTiers] = useState<T[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [addon, setAddon] = useState(25);
  const [loadErr, setLoadErr] = useState('');
  // Which plan card has "Upgrade to bookings" ticked (only one at a time).
  const [bookingFor, setBookingFor] = useState<string | null>(null);
  const [live, setLive] = useState<KeepItem[]>([]); // my live listings (not paused), oldest first
  const [change, setChange] = useState<Change | null>(null);
  const [trialEnd, setTrialEnd] = useState<string | null>(null); // a running Founding Merchant free trial
  const [picking, setPicking] = useState<T | null>(null); // smaller plan waiting for "which listings to keep"
  // Founding invite (v46): a code that works and lets them choose: every plan shows "Free until ..." and starts the trial.
  const [ready, setReady] = useState<ReadyInvite | null>(null);
  const [welcome, setWelcome] = useState<string | null>(null); // trial started: its end, for the welcome card
  const [starting, setStarting] = useState<string | null>(null);
  const [startErr, setStartErr] = useState('');
  // Phone apps (docs/IN-APP-PURCHASE-PLAN.md): no website prices or Pay there. With in-app buying on, the five
  // plans are sold through Apple / Google at the store's own price.
  const [storeSub, setStoreSub] = useState<StoreSub | null>(null);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [buying, setBuying] = useState<string | null>(null);
  const [buyMsg, setBuyMsg] = useState('');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return; // (Plan is for logged-in people only)
      const [t, p, a, s, c, tr] = await Promise.all([
        supabase.from('tiers').select('*').order('monthly_price'),
        supabase.from('profiles').select('id,tier_id,plan_expires_at,requested_tier,booking_requested').eq('id', user!.id).single(),
        supabase.from('addons').select('monthly_price').eq('id', 'booking').single(),
        supabase.from('services').select('id,title,photos,photo_focus').eq('merchant_id', user!.id).eq('active', true).eq('paused', false)
          .order('created_at'),
        supabase.rpc('my_plan_change').maybeSingle(),
        myTrialEnd(user!.id),
      ]);
      setTrialEnd(tr);
      if (STORE_APP) {
        const ss = await supabase.from('store_subscriptions').select('store,product_id,tier_id,booking,status,will_renew,expires_at')
          .eq('merchant_id', user!.id).maybeSingle();
        setStoreSub((ss.data as StoreSub | null) ?? null);
      }
      if (IN_APP_BUYING) loadPrices(user!.id).then(setPrices).catch((e) => setBuyMsg(e?.message ?? 'Store prices could not be loaded.'));
      // A plan or trial is already running: an invite code saved on this device is no longer needed.
      if (tr || (p.data?.plan_expires_at && new Date(p.data.plan_expires_at) > new Date())) forgetInvite();
      setLive((s.data as KeepItem[]) ?? []);
      setChange((c.data as Change | null) ?? null);
      if (!p.data) setLoadErr(p.error?.message ?? 'Could not load your plan.');
      const m = p.data as Me | null;
      setTiers((t.data as T[]) ?? []); setMe(m); if (a.data) setAddon(a.data.monthly_price);
      if (m?.booking_requested) setBookingFor(m.requested_tier ?? m.tier_id);
    })();
  }, [reload]);

  const withBooking = (t: T) => !t.booking_included && bookingFor === t.id;

  // Choosing a plan goes straight to checkout. The choice is saved so you know what to activate after payment.
  // A plan with fewer listings than I have live asks which ones to keep first.
  function choose(t: T) {
    if (t.max_services !== null && live.length > t.max_services) return setPicking(t);
    go(t);
  }
  async function keepAndGo(t: T, keep: string[]) {
    const { error } = await supabase.rpc('choose_listings_to_keep', { p_tier: t.id, p_keep: keep });
    if (error) return error.message;
    setPicking(null);
    go(t);
    return null;
  }
  // Start the free trial on the plan they picked (with bookings if ticked: free during the trial, paid after).
  async function startTrial(t: T) {
    if (!ready) return;
    setStarting(t.id); setStartErr('');
    const { data, error } = await supabase.rpc('redeem_invite', { p_code: ready.code, p_tier: t.id, p_booking: withBooking(t) });
    setStarting(null);
    if (error) return setStartErr(error.message);
    forgetInvite(); setReady(null); started(data as string);
  }
  // Trial started: straight to the listing form (a business that already has listings sees its Account instead).
  function started(ends: string) {
    if (live.length > 0) { setWelcome(ends); setReload((n) => n + 1); return; }
    router.replace({ pathname: '/offer', params: { trial: ends } });
  }
  const trialDay = ready ? bookingDay(`${ready.ends}T12:00:00-04:00`) : '';

  async function go(t: T) {
    if (!me) return;
    if (STORE_APP) return IN_APP_BUYING ? buyInApp(t) : undefined;
    const booking = withBooking(t);
    await supabase.from('profiles').update({ requested_tier: t.id, booking_requested: booking }).eq('id', me.id);
    router.push({ pathname: '/checkout', params: { tier: t.id, booking: booking ? '1' : '0', ...(next ? { next } : {}) } });
  }

  // In-app purchase (Track B). The plan only changes once Apple / Google, through RevenueCat, tell Servly's
  // server (store-events); this waits for that, then reloads.
  async function buyInApp(t: T) {
    if (!me) return;
    const product = productId(t.id, withBooking(t));
    setBuying(t.id); setBuyMsg('');
    const r = await buyPlan(me.id, product, storeSub);
    if (r !== 'ok') { setBuying(null); if (r !== 'cancelled') setBuyMsg(r); return; }
    for (let i = 0; i < 15; i++) {
      await new Promise((ok) => setTimeout(ok, 2000));
      const { data } = await supabase.from('store_subscriptions').select('product_id,expires_at').eq('merchant_id', me.id).maybeSingle();
      if (data && String(data.product_id).startsWith(product) && data.expires_at && new Date(data.expires_at) > new Date()) break;
    }
    setBuying(null);
    if (next === 'offer' && live.length === 0) return router.replace({ pathname: '/offer', params: { paid: '1' } });
    setReload((n) => n + 1);
  }
  async function restoreBuys() {
    if (!me) return;
    setBuyMsg('');
    const r = await restore(me.id);
    setBuyMsg(r === 'ok' ? 'Purchases restored. Your plan will update in a moment.' : r);
    setTimeout(() => setReload((n) => n + 1), 4000);
  }

  const active = !!me?.plan_expires_at && new Date(me.plan_expires_at) > new Date();
  const current = tiers.find((t) => t.id === me?.tier_id);
  // Track B: when the in-app buttons show (store payer: always; otherwise only in the last 7 days of a trial or paid month).
  const storeRenews = !!storeSub && storeSub.will_renew && storeSub.status === 'active' && !!storeSub.expires_at && new Date(storeSub.expires_at) > new Date();
  const buyOpen = IN_APP_BUYING && (storeRenews || !active || canBuyNow(me?.plan_expires_at));
  const buyFrom = active && me?.plan_expires_at ? bookingDay(new Date(new Date(me.plan_expires_at).getTime() - BUY_WINDOW_DAYS * 864e5).toISOString()) : '';
  const keptTitles = (change?.keep_listings ?? []).map((id) => live.find((l) => l.id === id)?.title).filter(Boolean).join(', ');

  return (
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={ui.page}>
        <TopBar />
        <WideSplit>
        <PaymentNotice status={payment} order={order} onPaid={() => setReload((n) => n + 1)} />
        <Text style={ui.h1}>{next === 'offer' ? 'Choose a plan to start selling' : 'Your plan'}</Text>
        {/* Founding Business code (v41): only for people with no plan running and no trial yet. */}
        {!!welcome && <FoundingWelcome ends={welcome} next={next} />}
        {!!ready && (
          <View style={[ui.card, { borderColor: colors.gold, borderWidth: 2, gap: 6 }]}>
            <Text style={ui.h2}>Your code works!</Text>
            <Text style={ui.muted}>Choose the plan that fits your business below. Everything is free until {trialDay}. Nothing to pay now, and no card needed.</Text>
            {!!startErr && <Text style={ui.error}>{startErr}</Text>}
          </View>
        )}
        {!STORE_APP && !!me && !active && !trialEnd && !ready && !welcome && <InviteCode initial={invite} onReady={setReady} onStarted={started} />}
        {next === 'offer' && <Text style={ui.muted}>Your plan decides how many services you can list.{STORE_APP ? '' : " You'll create your listing right after checkout."}</Text>}
        {IN_APP_BUYING && (
          <View style={[ui.card, { gap: 8 }]}>
            <Text style={{ fontSize: 14, lineHeight: 20, color: colors.ink }}>
              Plans are monthly subscriptions through {storeName(Platform.OS === 'ios' ? 'apple' : 'google')}. They renew automatically every month until you cancel, at least 24 hours before the end of the month, in your {Platform.OS === 'ios' ? 'App Store' : 'Google Play'} account settings.
            </Text>
            <Text style={{ fontSize: 14 }}>
              <Text style={{ color: colors.blue, fontWeight: '700', textDecorationLine: 'underline' }} onPress={() => router.push('/terms')}>Terms of Use</Text>
              {'  ·  '}
              <Text style={{ color: colors.blue, fontWeight: '700', textDecorationLine: 'underline' }} onPress={() => router.push('/privacy')}>Privacy Policy</Text>
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Pressable style={[ui.btn, ui.outline, { paddingVertical: 8 }]} onPress={restoreBuys}><Text style={[ui.btnText, { color: colors.ink }]}>Restore purchases</Text></Pressable>
              {!!storeSub && !!me && <Pressable style={[ui.btn, ui.outline, { paddingVertical: 8 }]} onPress={() => manage(me.id)}><Text style={[ui.btnText, { color: colors.ink }]}>Manage subscription</Text></Pressable>}
            </View>
            {!!buyMsg && <Text style={ui.muted}>{buyMsg}</Text>}
          </View>
        )}
        {!STORE_APP && <Text style={[ui.muted, { fontSize: 14, lineHeight: 20 }]}>
          Plans renew every month until you cancel. No refund once a month has started.{' '}
          <Text style={{ color: colors.blue, fontWeight: '700', textDecorationLine: 'underline' }} onPress={() => router.push('/refunds' as Href)}>
            Refund and Cancellation Policy
          </Text>
        </Text>}
        {!me ? (loadErr ? <Text style={ui.error}>{loadErr}</Text> : <PinLoader />) : (
          <>
            <Text style={{ fontSize: 16, color: active ? colors.blue : colors.red, fontWeight: '700' }}>
              {active ? planStatus(current?.name, me.plan_expires_at!, trialEnd) : ready ? 'Choose your plan to start your free trial.'
                : STORE_APP ? (IN_APP_BUYING ? 'No active plan. Choose one below to show your listings to customers.' : "You don't have an active plan. Your listings are hidden from customers.")
                : 'No active plan. Your listings are hidden from customers until you pay.'}
            </Text>
            {storeRenews && <Text style={ui.muted}>Renews automatically through {storeName(storeSub!.store)}.</Text>}
            {IN_APP_BUYING && !buyOpen && !!buyFrom && <Text style={ui.muted}>You can choose a plan here from {buyFrom}.</Text>}
            {IN_APP_BUYING && buyOpen && !!trialEnd && <Text style={ui.muted}>A plan chosen now starts today. Your free trial ends on {bookingDay(trialEnd)}.</Text>}
            {!!change?.next_tier && (
              <View style={[ui.card, { borderColor: colors.gold, borderWidth: 2, gap: 6 }]}>
                <Text style={ui.h2}>Moving to {change.next_tier_name} on {new Date(change.next_tier_at!).toLocaleDateString()}</Text>
                <Text style={ui.muted}>
                  You keep {current?.name} until then.{keptTitles ? ` You're keeping: ${keptTitles}.` : ''} Other listings over the {change.next_tier_name} limit
                  will be paused.{STORE_APP ? '' : ` Renew ${current?.name} before then to stay on it.`}
                </Text>
              </View>
            )}
            {tiers.map((t) => {
              const isCurrent = active && me.tier_id === t.id;
              const price = t.monthly_price + (withBooking(t) ? addon : 0);
              const storePrice = prices[productId(t.id, withBooking(t))];
              const isStoreCurrent = storeRenews && storeSub!.product_id.startsWith(productId(t.id, withBooking(t)));
              const body = (
                <>
                  {isCurrent &&<Text style={{ color: colors.blue, fontWeight: '800', letterSpacing: 2, fontSize: 12 }}>YOUR CURRENT PLAN</Text>}
                  <Text style={ui.h2}>{STORE_APP ? t.name : `${t.name} · ${t.monthly_price} XCD / month${abst.on ? ` + ABST ${ratePct(abst)}` : ''}`}</Text>
                  <Text style={ui.muted}>Business profile, customer messaging and call</Text>
                  <Text style={ui.muted}>{t.max_services ?? 'Unlimited'} service listing{t.max_services === 1 ? '' : 's'}</Text>
                  {t.priority_rank > 0 && <Text style={ui.muted}>{t.priority_rank > 1 ? 'Top placement in search' : 'Priority placement in search'}</Text>}
                  {/* Bookings, worded as an upgrade that names what the merchant gets (not an "add-on"). */}
                  {t.booking_included ? <Text style={ui.muted}>Bookings included: customers book you right in the app</Text> : (
                    <>
                      <Pressable style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }} onPress={() => setBookingFor(bookingFor === t.id ? null : t.id)}
                        accessibilityRole="checkbox" accessibilityState={{ checked: withBooking(t) }}>
                        <Ionicons name={withBooking(t) ? 'checkbox' : 'square-outline'} size={26} color={colors.blue} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink }}>Upgrade to bookings: let customers book you</Text>
                          <Text style={{ fontSize: 14, color: colors.muted, lineHeight: 20 }}>Fill your calendar without back-and-forth messages{STORE_APP ? '' : ` · +${addon} XCD / month`}</Text>
                        </View>
                      </Pressable>
                      <Text style={{ fontSize: 13, color: colors.muted, marginLeft: 36 }}>Or get bookings included with Business.</Text>
                    </>
                  )}
                  {ready ? (
                    <>
                      {/* Founding trial: free now, and the price after the trial (plan + bookings when ticked). */}
                      <View style={{ backgroundColor: '#FFFBEA', borderColor: colors.gold, borderWidth: 1, borderRadius: 12, padding: 10, gap: 2 }}>
                        <Text style={{ fontWeight: '800', color: colors.ink, fontSize: 16 }}>Free until {trialDay}</Text>
                        <Text style={{ color: colors.ink, fontSize: 14, lineHeight: 20 }}>
                          Then {price} XCD / month{withBooking(t) ? ` (${t.name} ${t.monthly_price} + bookings ${addon})` : ''}{abst.on ? ' + ABST' : ''}.
                        </Text>
                      </View>
                      <Pressable style={[ui.btn, ui.primary]} onPress={() => startTrial(t)} disabled={!!starting}>
                        <Text style={[ui.btnText, { color: '#fff' }]}>{starting === t.id ? 'Starting...' : `Start free trial on ${t.name}`}</Text>
                      </Pressable>
                    </>
                  ) : STORE_APP ? (
                    // Phone apps: no website price or Pay (Track A); in-app buying (Track B) shows the store's price.
                    IN_APP_BUYING && buyOpen && (isStoreCurrent ? (
                      <Text style={{ color: colors.blue, fontWeight: '800' }}>Your current plan{storePrice ? ` · ${storePrice} / month` : ''}</Text>
                    ) : (
                      <Pressable style={[ui.btn, ui.primary]} onPress={() => choose(t)} disabled={!!buying || !storePrice}>
                        <Text style={[ui.btnText, { color: '#fff' }]}>
                          {buying === t.id ? 'Waiting for the store...' : storePrice ? `Choose ${t.name}${withBooking(t) ? ' with bookings' : ''} · ${storePrice} / month` : 'Loading price...'}
                        </Text>
                      </Pressable>
                    ))
                  ) : (
                    <Pressable style={[ui.btn, ui.primary]} onPress={() => choose(t)}>
                      <Text style={[ui.btnText, { color: '#fff' }]}>{isCurrent ? 'Renew' : 'Choose'} {t.name} · {price} XCD{abst.on ? ' + ABST' : ''}</Text>
                    </Pressable>
                  )}
                </>
              );
              // Growth is highlighted: the flag-ribbon frame from the Home screen and a "Most popular" badge.
              if (t.id === FEATURED) return <FlagFrame key={t.id} badge="MOST POPULAR">{body}</FlagFrame>;
              return <View key={t.id} style={[ui.card, isCurrent && { borderColor: colors.blue, borderWidth: 2 }]}>{body}</View>;
            })}
          </>
        )}
        </WideSplit>
      </ScrollView>
      <KeepListings plan={picking?.name ?? null} limit={picking?.max_services ?? 0} listings={live} initial={change?.keep_listings}
        onCancel={() => setPicking(null)} onConfirm={(keep) => keepAndGo(picking!, keep)} />
    </SafeAreaView>
  );
}
