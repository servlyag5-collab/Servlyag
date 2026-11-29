import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TopBar } from '../components/Menu';
import { WideSplit } from '../components/WideSplit';
import { PinLoader } from '../components/PinLoader';
import { forgetAccount, rememberCurrent, switchTo, type SavedAccount } from '../lib/accounts';
import { setMode } from '../lib/mode';
import { useSession } from '../lib/session';
import { colors, ui } from '../lib/theme';

// Switch account (owner 2026-11-28): only for the Servly team. Lists the accounts saved on this device;
// tap one to switch without logging out. "Add another account" logs in a second account on top.
export default function Accounts() {
  const session = useSession();
  const uid = session?.user.id;
  const [list, setList] = useState<SavedAccount[] | null>(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');

  useFocusEffect(useCallback(() => { if (uid) rememberCurrent().then(setList); }, [uid]));

  async function pick(a: SavedAccount) {
    if (a.id === uid) return;
    setBusy(a.id); setMsg('');
    const err = await switchTo(a);
    setBusy('');
    if (err) { setMsg(err); setList(await rememberCurrent()); return; }
    setMode('customer'); // each account starts in customer view; the menu offers Merchant view when it has listings
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  }

  async function remove(a: SavedAccount) {
    await forgetAccount(a.id);
    setList(await rememberCurrent());
  }

  const allowed = !!list?.some((a) => a.admin);
  return (
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={ui.page}>
        <TopBar />
        <WideSplit>
          <Text style={ui.h1}>Switch account</Text>
          {!session || !list ? <PinLoader /> : !allowed ? (
            <Text style={ui.muted}>This page is for the Servly team.</Text>
          ) : (
            <>
              <Text style={ui.muted}>Accounts saved on this device. Tap one to switch, no password needed. Notifications follow the account you're using.</Text>
              {list.map((a) => {
                const on = a.id === uid;
                return (
                  <View key={a.id} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }, on && { borderColor: colors.blue, borderWidth: 2 }]}>
                    <Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={() => pick(a)} disabled={on || !!busy}
                      accessibilityLabel={on ? `${a.name}, in use` : `Switch to ${a.name}`}>
                      <Ionicons name={a.admin ? 'shield-checkmark' : 'storefront'} size={26} color={colors.blue} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>{a.name}</Text>
                        <Text style={ui.muted}>{a.email}</Text>
                        {on && <Text style={{ color: colors.blue, fontWeight: '700' }}>In use now</Text>}
                      </View>
                      {busy === a.id && <ActivityIndicator color={colors.blue} />}
                    </Pressable>
                    {!on && (
                      <Pressable onPress={() => remove(a)} hitSlop={8} accessibilityLabel={`Remove ${a.name} from this device`}>
                        <Text style={{ color: colors.red, fontWeight: '700', fontSize: 13 }}>Remove</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
              {!!msg && <Text style={ui.error}>{msg}</Text>}
              <Pressable style={[ui.btn, ui.outline, { flexDirection: 'row', gap: 8 }]} onPress={() => router.push('/login')}>
                <Ionicons name="person-add-outline" size={18} color={colors.blue} />
                <Text style={[ui.btnText, { color: colors.ink }]}>Add another account</Text>
              </Pressable>
              <Text style={ui.muted}>Keep this phone locked with a PIN or fingerprint: anyone holding it can open these accounts.</Text>
            </>
          )}
        </WideSplit>
      </ScrollView>
    </SafeAreaView>
  );
}
