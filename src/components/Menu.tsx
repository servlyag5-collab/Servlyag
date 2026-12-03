import { useCallback, useRef, useState, type RefObject } from 'react';
import { Image, Modal, Pressable, Text, View, type ViewInstance } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, usePathname, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { replayGuide, replayMerchantGuide } from './FirstTimeGuide';
import { LogoTip } from './LogoTip';
import { hasBookingApp } from '../lib/bookings';
import { isUnread, type Conversation } from '../lib/chat';
import { forgetThisDevice } from '../lib/push';
import { forgetAccount, savedAccounts } from '../lib/accounts';
import { setMode, useMode } from '../lib/mode';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';
import { colors, ui, SIDE, WIDE } from '../lib/theme';

type Item = { label: string; hint?: string; path?: string; badge?: number; onPress: () => void };

// The ☰ button and its menu, for logged-in users. Guests see nothing here.
export function MenuButton() {
  const session = useSession();
  const uid = session?.user.id;
  const mode = useMode();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [hasBooking, setHasBooking] = useState(false);
  const [hasListings, setHasListings] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [savedAdmin, setSavedAdmin] = useState(false); // an admin account is saved on this device (Switch account)

  useFocusEffect(useCallback(() => {
    if (!uid) return;
    // Only people with at least one listing can switch to merchant view.
    supabase.from('services').select('id', { count: 'exact', head: true }).eq('merchant_id', uid).is('deleted_at', null)
      .then((c) => {
        const has = (c.count ?? 0) > 0;
        setHasListings(has);
        if (!has) setMode('customer');
      });
    // Unread conversations in the current view (as a customer, or as a merchant).
    supabase.from('conversations').select('id,customer_id,merchant_id,last_message,last_message_at,customer_read_at,merchant_read_at')
      .eq(mode === 'merchant' ? 'merchant_id' : 'customer_id', uid).limit(500)
      .then(({ data }) => setUnread(((data as Conversation[]) ?? []).filter((c) => isUnread(c, uid)).length));
    // Merchant Bookings shows when they have the booking app (Business tier, or the paid add-on).
    hasBookingApp().then(setHasBooking);
    // The owner's dashboard shows only for admins (you add yourself in SQL).
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(!!data));
    savedAccounts().then((l) => setSavedAdmin(l.some((a) => a.admin)));
  }, [uid, mode]));

  if (!session) return null;
  const merchant = mode === 'merchant';
  const go = (href: Href) => { setOpen(false); router.navigate(href); };

  function toggle() {
    setOpen(false);
    setMode(merchant ? 'customer' : 'merchant');
    // Messages and Bookings simply switch to the other view's list; a merchant without the booking app leaves Bookings.
    if (!merchant && path === '/bookings' && !hasBooking) router.replace('/messages');
  }

  // Customer view: back to Home, then the first-time guide plays again. Merchant view: to Account, then the
  // merchant welcome tour plays again. (Phones and phone-sized browsers; not computers.)
  function howTo() {
    setOpen(false);
    if (merchant) {
      if (path !== '/account') router.navigate('/account');
      setTimeout(replayMerchantGuide, path === '/account' ? 50 : 600);
      return;
    }
    if (path !== '/') router.dismissTo('/');
    setTimeout(replayGuide, path === '/' ? 50 : 450);
  }

  // Go to Home FIRST, then log out. (Logging out while still on Account, Messages and other
  // logged-in-only screens made the app fall back to whatever was underneath, such as Log in.)
  async function logOut() {
    setOpen(false);
    setMode('customer');
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
    await forgetThisDevice();
    if (uid) await forgetAccount(uid); // logging out also removes it from Switch account
    await supabase.auth.signOut();
  }

  const items: Item[] = [
    { label: 'Browse', path: '/', onPress: () => go('/') },
    { label: 'Messages', path: '/messages', badge: unread, onPress: () => go('/messages') },
    ...(merchant
      ? (hasBooking ? [{ label: 'Bookings', path: '/bookings', onPress: () => go('/bookings') }] : [])
      : [{ label: 'My bookings', path: '/bookings', onPress: () => go('/bookings') }]),
    // "Run a business?" (owner 2026-12-02): for people with no listing yet, same as the card on Home.
    ...(!hasListings ? [{ label: 'Run a business?', hint: 'List your services on Servly', path: '/offer', onPress: () => go('/offer') }] : []),
    ...(hasListings ? [{ label: merchant ? 'Customer' : 'Merchant', hint: merchant ? 'Switch to customer view' : 'Switch to merchant view', onPress: toggle }] : []),
    { label: 'Account', path: '/account', onPress: () => go('/account') },
    ...(merchant ? [{ label: 'Contact support', hint: 'Billing or other problems', path: '/support', onPress: () => go('/support') }] : []),
    ...(isAdmin ? [{ label: 'Admin', hint: 'Plans, support and reports', path: '/admin', onPress: () => go('/admin' as Href) }] : []),
    ...(isAdmin || savedAdmin ? [{ label: 'Switch account', hint: 'Admin and your business, no log out', path: '/accounts', onPress: () => go('/accounts' as Href) }] : []),
  ];

  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={10} accessibilityLabel="Open menu">
        <Ionicons name="menu" size={30} color={colors.ink} />
        {unread > 0 && (
          <View style={{ position: 'absolute', top: -4, right: -8, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{unread}</Text>
          </View>
        )}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(20,33,43,0.25)' }} onPress={() => setOpen(false)}>
          {/* Drops down under the ☰ button: far right on computers, inside the app column on phones. */}
          <View style={{ width: '100%', ...(WIDE ? {} : { maxWidth: 640, alignSelf: 'center' as const }), alignItems: 'flex-end', paddingHorizontal: SIDE, paddingTop: insets.top + 56 }}>
            <Pressable style={[ui.card, { width: 300, maxWidth: '100%', padding: 12, gap: 4 }]}>
              <Text style={{ color: colors.blue, fontWeight: '800', letterSpacing: 2, fontSize: 12, paddingHorizontal: 18, paddingTop: 6, paddingBottom: 4 }}>
                {merchant ? 'MERCHANT VIEW' : 'CUSTOMER VIEW'}
              </Text>
              {items.map((it) => {
                const active = !!it.path && it.path === path;
                return (
                  <Pressable key={it.label} onPress={it.onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, borderRadius: 14, backgroundColor: active ? colors.blue : 'transparent' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: active ? '#fff' : colors.muted }}>{it.label}</Text>
                      {!!it.hint && <Text style={{ fontSize: 13, color: colors.muted }}>{it.hint}</Text>}
                    </View>
                    {!!it.badge && (
                      <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: active ? '#fff' : colors.red, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: active ? colors.blue : '#fff', fontSize: 12, fontWeight: '800' }}>{it.badge}</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
              <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 6 }} />
              {/* "How to use Servly": on every screen size (computers since 2026-11-20). */}
              {(
                <Pressable onPress={howTo} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 14, borderRadius: 14 }}>
                  <Ionicons name="help-circle-outline" size={22} color={colors.blue} />
                  <Text style={{ fontSize: 18, fontWeight: '800', color: colors.muted }}>How to use Servly</Text>
                </Pressable>
              )}
              <Pressable onPress={logOut} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 14, borderRadius: 14 }}>
                <Ionicons name="log-out-outline" size={22} color={colors.red} />
                <Text style={{ fontSize: 18, fontWeight: '800', color: colors.red }}>Log out</Text>
              </Pressable>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const BAR_LOGO_W = 104;          // width of the small top-bar logo
const LOGO_RATIO = 549 / 2066;   // logo.png height / width

// "← Back" on the left, a small Servly logo in the middle (tap = Home), the ☰ menu on the right.
// The two sides take equal space so the logo stays centred, even for guests (no ☰). Used on every inner screen.
// `menuRef` lets a page's guide light up the ☰ button (the merchant welcome tour on Account).
export function TopBar({ menuRef }: { menuRef?: RefObject<ViewInstance | null> } = {}) {
  const logo = useRef<ViewInstance>(null);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 16 }}>← Back</Text>
        </Pressable>
      </View>
      <Pressable onPress={() => router.dismissTo('/')} accessibilityLabel="Servly home">
        {/* Like the Home logo: the whole map pin, then the name cropped just below its flag underline (no slogan),
            centred on the pin's height. */}
        <View ref={logo} collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', gap: BAR_LOGO_W * 0.06 }}>
          <View style={{ width: BAR_LOGO_W * 0.215, height: BAR_LOGO_W * LOGO_RATIO, overflow: 'hidden' }}>
            <Image source={require('../../assets/logo.png')} style={{ width: BAR_LOGO_W, height: BAR_LOGO_W * LOGO_RATIO }} />
          </View>
          <View style={{ width: BAR_LOGO_W * 0.725, height: BAR_LOGO_W * LOGO_RATIO * 0.63, overflow: 'hidden' }}>
            <Image source={require('../../assets/logo.png')} style={{ width: BAR_LOGO_W, height: BAR_LOGO_W * LOGO_RATIO, marginLeft: -BAR_LOGO_W * 0.275 }} />
          </View>
        </View>
      </Pressable>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <View ref={menuRef} collapsable={false}><MenuButton /></View>
      </View>
      {/* Once per device, the first inner page after the Home guide: "tap the logo to go Home". */}
      <LogoTip logo={logo} />
    </View>
  );
}
