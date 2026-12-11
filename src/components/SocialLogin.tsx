import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import { appleLoginShown, googleLoginShown, saveScreenName, screenNameNeeded, signInWithApple, signInWithGoogle } from '../lib/socialLogin';
import { colors, ui } from '../lib/theme';

export const socialLoginShown = appleLoginShown || googleLoginShown;

// "Continue with Apple" / "Continue with Google" above the email form (Login and Sign up).
// onSignedIn gets the name to suggest when the person still needs a screen name, else null.
export function SocialButtons({ onSignedIn, onError }: { onSignedIn: (needName: string | null) => void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState<'' | 'google' | 'apple'>('');
  if (!socialLoginShown) return null;

  async function google() {
    setBusy('google'); onError('');
    const err = await signInWithGoogle();
    if (err === 'leaving') return; // website: the page is on its way to Google; /auth-callback finishes the sign-in
    if (err === null) onSignedIn(await screenNameNeeded());
    else if (err !== 'cancel') onError(err);
    setBusy('');
  }
  async function apple() {
    setBusy('apple'); onError('');
    const r = await signInWithApple();
    if (r.error === null) onSignedIn(await screenNameNeeded(r.name));
    else if (r.error !== 'cancel') onError(r.error);
    setBusy('');
  }

  return (
    <View style={{ gap: 10 }}>
      {appleLoginShown && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={10}
          style={{ height: 52, width: '100%', opacity: busy ? 0.6 : 1 }}
          onPress={() => { if (!busy) apple(); }}
        />
      )}
      {googleLoginShown && (
        <Pressable accessibilityRole="button" onPress={google} disabled={!!busy}
          style={[ui.btn, { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }]}>
          {busy === 'google' ? <ActivityIndicator color={colors.ink} /> : (
            <>
              <Ionicons name="logo-google" size={20} color={colors.ink} />
              <Text style={[ui.btnText, { color: colors.ink }]}>Continue with Google</Text>
            </>
          )}
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        <Text style={ui.muted}>or use your email</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
      </View>
    </View>
  );
}

// After a first Google/Apple sign-in: choose the name shown on reviews and messages.
export function ScreenNameStep({ suggested, onDone }: { suggested: string; onDone: () => void }) {
  const [name, setName] = useState(suggested);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function save() {
    if (!name.trim()) return setMsg('Please enter a name.');
    setBusy(true); setMsg('');
    const err = await saveScreenName(name);
    setBusy(false);
    if (err) setMsg(err); else onDone();
  }
  return (
    <View style={{ gap: 12 }}>
      <Text style={ui.h2}>Choose your screen name</Text>
      <Text style={ui.muted}>Shown on your reviews and messages. You can change it later in Account.</Text>
      <TextInput placeholderTextColor={colors.muted} style={ui.field} placeholder="Name" maxLength={40}
        autoComplete="name" value={name} onChangeText={setName} onSubmitEditing={save} />
      {!!msg && <Text style={ui.error}>{msg}</Text>}
      <Pressable style={[ui.btn, ui.primary]} onPress={save} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={[ui.btnText, { color: '#fff' }]}>Continue</Text>}
      </Pressable>
    </View>
  );
}
