import { useState, type ComponentProps } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SunGlow } from '../components/SunGlow';
import { APP_STORE_URL, deviceOf, GOOGLE_PLAY_URL, LAUNCH_DAY, OPENING_LINE, type Device } from '../lib/stores';
import { colors, flag, fonts } from '../lib/theme';

// "Get Servly" (https://servlyag.com/get): the page the printed QR stickers open. People CHOOSE (no automatic
// redirect, owner 2026-12-02): iPhone = Get the app (App Store) or Use the website; Android = the same with
// Google Play; computers = both store buttons and Use the website. Store links live in src/lib/stores.ts and stay
// empty until Servly is in each store; then the page says the app is on its way. Before launch,
// servlyag.com is the Coming soon site, which has its own /get page (coming-soon/get.template.html).

const LOGO_RATIO = 549 / 2066; // logo.png height / width
const STORE: Record<'iphone' | 'android', { name: string; url: string; icon: ComponentProps<typeof Ionicons>['name'] }> = {
  iphone: { name: 'App Store', url: APP_STORE_URL, icon: 'logo-apple' },
  android: { name: 'Google Play', url: GOOGLE_PLAY_URL, icon: 'logo-google-playstore' },
};

function open(url: string) {
  // Same tab, so a phone hands the link straight to its store app.
  if (typeof window !== 'undefined') window.location.href = url;
}

export default function Get() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [device] = useState<Device>(() => typeof navigator === 'undefined' ? 'computer'
    : deviceOf(navigator.userAgent, navigator.maxTouchPoints ?? 0));
  if (Platform.OS !== 'web') return <Redirect href="/" />; // already in the app

  const launched = Date.now() >= LAUNCH_DAY;
  const narrow = width < 430;
  const website = () => router.replace('/');
  const phone = device === 'computer' ? null : STORE[device];
  const ready = phone ? !!phone.url : !!(APP_STORE_URL || GOOGLE_PLAY_URL);

  const title = !launched ? OPENING_LINE : 'Get Servly';
  const lead = !launched
    ? phone
      ? `The Servly app arrives on ${phone.name} on opening day. Find local photographers, hair salons, caterers and more.`
      : 'The Servly app arrives on the App Store and Google Play on opening day.'
    : ready
      ? phone ? 'Find, message and call local services. Get the free app, or use the website.' : 'Find, message and call local services. Get the free app on your phone, or use the website here.'
      : phone
        ? `The Servly app is on its way to ${phone.name}. Use the website for now: find, message and call local services.`
        : 'The Servly app is on its way to the App Store and Google Play. Use the website for now.';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 16, paddingTop: narrow ? 20 : 40, alignItems: 'center', gap: 22 }}>
        <Image source={require('../../assets/logo.png')} accessibilityLabel="Servly AG" style={{ width: 200, height: 200 * LOGO_RATIO }} />

        {/* The harbour at sunrise: navy panel, the flag's gold sun, flag ribbon along the bottom (all five colours). */}
        <View style={{ width: '100%', maxWidth: 560, backgroundColor: colors.harbour, borderRadius: 28, overflow: 'hidden', boxShadow: '0px 14px 32px rgba(11, 58, 99, 0.28)' }}>
          <SunGlow style={{ position: 'absolute', right: -70, top: -80, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(252, 209, 22, 0.16)' }} />
          <View pointerEvents="none" style={{ position: 'absolute', right: -42, top: -48, width: 130, height: 130, borderRadius: 65, backgroundColor: colors.gold }} />
          <View style={{ padding: 24, paddingTop: narrow ? 56 : 40, gap: 14 }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: narrow ? 32 : 40, lineHeight: narrow ? 35 : 43, color: '#fff', letterSpacing: -0.8, maxWidth: '84%' }}>
              {title}
            </Text>
            <Text style={{ color: '#CFE3F5', fontSize: 17, lineHeight: 24 }}>{lead}</Text>

            <View style={{ gap: 12, marginTop: 8 }}>
              {phone && !!phone.url && (
                <Pressable accessibilityRole="link" onPress={() => open(phone.url)}
                  style={{ height: 60, borderRadius: 16, backgroundColor: colors.gold, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                  <Ionicons name={phone.icon} size={24} color={colors.ink} />
                  <Text style={{ fontFamily: fonts.title, fontSize: 19, color: colors.ink }}>Get the app</Text>
                </Pressable>
              )}
              {!phone && (
                <View style={{ flexDirection: narrow ? 'column' : 'row', gap: 12 }}>
                  {(['iphone', 'android'] as const).map((d) => <StoreButton key={d} store={STORE[d]} />)}
                </View>
              )}
              {/* The website is the main button whenever there's no store link to send them to. */}
              <Pressable accessibilityRole="link" onPress={website}
                style={[{ height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
                  !ready ? { backgroundColor: colors.gold } : phone ? { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)' } : { backgroundColor: '#fff' }]}>
                <Text style={{ fontFamily: fonts.title, fontSize: 18, color: ready && phone ? '#fff' : colors.ink }}>
                  {launched ? 'Use the website' : 'Have a look at the website'}
                </Text>
              </Pressable>
            </View>
          </View>
          <View style={{ flexDirection: 'row', height: 6 }}>
            {flag.map((st, i) => <View key={i} style={{ flex: st.flex, backgroundColor: st.color }} />)}
          </View>
        </View>

        <Text style={{ color: colors.muted, fontSize: 14, textAlign: 'center' }}>Local services across Antigua and Barbuda</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// Computers: one button per store. Before a store link is filled in, it shows "coming soon" and does nothing.
function StoreButton({ store }: { store: (typeof STORE)['iphone'] }) {
  const live = !!store.url;
  return (
    <Pressable accessibilityRole="link" disabled={!live} onPress={() => open(store.url)}
      style={{ flex: 1, height: 60, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        backgroundColor: live ? colors.gold : 'rgba(255,255,255,0.08)', borderWidth: live ? 0 : 1, borderColor: 'rgba(255,255,255,0.3)' }}>
      <Ionicons name={store.icon} size={24} color={live ? colors.ink : '#CFE3F5'} />
      <View>
        <Text style={{ fontSize: 12, color: live ? colors.ink : '#9FBCD6' }}>{live ? 'Get it on' : 'Coming soon to'}</Text>
        <Text style={{ fontFamily: fonts.title, fontSize: 18, color: live ? colors.ink : '#fff' }}>{store.name}</Text>
      </View>
    </Pressable>
  );
}
