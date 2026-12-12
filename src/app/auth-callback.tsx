import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TopBar } from '../components/Menu';
import { PinLoader } from '../components/PinLoader';
import { ScreenNameStep } from '../components/SocialLogin';
import { keptAuthLink } from '../lib/authLink';
import { finishFromLink, screenNameNeeded } from '../lib/socialLogin';
import { supabase } from '../lib/supabase';
import { colors, ui } from '../lib/theme';

// Where "Continue with Google" comes back to.
// Website: the address carries the sign-in tokens; this screen signs in, asks for a screen name the first time, then goes Home.
// Phones: the login screen finishes the sign-in itself; if the phone also opens this screen, it just steps out of the way.
export default function AuthCallback() {
  const [needName, setNeedName] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const home = () => router.replace('/');

  useEffect(() => {
    if (Platform.OS !== 'web') {
      // Phones: normally the login screen finishes the sign-in (it gets the link from the Google window).
      // If it hasn't after a moment (some Android phones close that window without handing the link over),
      // this screen finishes it with the link the app received.
      let stop = false;
      (async () => {
        for (let i = 0; i < 20 && !stop; i++) {
          const { data } = await supabase.auth.getSession();
          if (data.session) { if (router.canGoBack()) router.back(); else home(); return; }
          const link = i >= 4 ? keptAuthLink() : null;
          if (link) {
            const err = await finishFromLink(link);
            if (stop) return;
            if (err) return setMsg(err);
            const n = await screenNameNeeded();
            if (stop) return;
            if (n === null) home(); else setNeedName(n);
            return;
          }
          await new Promise((r) => setTimeout(r, 400));
        }
        if (!stop) setMsg('Google sign-in did not finish. Please try again.');
      })();
      return () => { stop = true; };
    }
    (async () => {
      const err = await finishFromLink(window.location.href);
      if (err) return setMsg(err);
      window.history.replaceState(null, '', '/auth-callback'); // take the tokens out of the address bar
      const n = await screenNameNeeded();
      if (n === null) home(); else setNeedName(n);
    })();
  }, []);

  // Phones: while the sign-in finishes this screen is only a plain background (no logo bar, no spinner), so the
  // step from Google back to the app looks like one smooth move (owner 2026-12-11: the in-between screens flickered).
  // It only shows something if the person still needs a screen name or the sign-in failed.
  if (Platform.OS !== 'web' && needName === null && !msg) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={ui.page}>
        <TopBar />
        <View style={ui.card}>
          {needName !== null ? <ScreenNameStep suggested={needName} onDone={home} />
            : msg ? (
              <View style={{ gap: 12 }}>
                <Text style={ui.h2}>Sign-in didn't finish</Text>
                <Text style={ui.error}>{msg}</Text>
                <Pressable style={[ui.btn, ui.primary]} onPress={() => router.replace('/login')}>
                  <Text style={[ui.btnText, { color: '#fff' }]}>Back to log in</Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
                <PinLoader size={30} />
                <Text style={{ color: colors.muted }}>Signing you in...</Text>
              </View>
            )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
