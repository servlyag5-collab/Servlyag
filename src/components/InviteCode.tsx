import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { bookingDay } from '../lib/bookings';
import { forgetInvite, savedInvite } from '../lib/invite';
import { supabase } from '../lib/supabase';
import { colors, ui } from '../lib/theme';

// A code that works and lets the business choose its plan (v46): the Plan screen then shows "Free until ..." on
// every plan and starts the trial on the one they pick.
export type ReadyInvite = { code: string; ends: string }; // ends = the trial's last day, "YYYY-MM-DD"

// "Welcome, Founding Business!" once the free trial has started.
export function FoundingWelcome({ ends, next }: { ends: string; next?: string }) {
  return (
    <View style={[ui.card, { borderColor: colors.blue, borderWidth: 2, gap: 8 }]}>
      <Text style={ui.h2}>Welcome, Founding Business!</Text>
      <Text style={ui.muted}>Your free trial is on until {bookingDay(ends)}. Create your listing so customers can find you.</Text>
      <Pressable style={[ui.btn, ui.primary]} onPress={() => router.push('/offer' as Href)}>
        <Text style={[ui.btnText, { color: '#fff' }]}>{next === 'offer' ? 'Continue: create your listing' : 'Create your listing'}</Text>
      </Pressable>
    </View>
  );
}

// Plan screen: "Have a Founding Business code?" (database v41/v46). The code only works for the email it was made
// for, once. A code that names a plan starts the trial straight away; a "they choose" code hands over to the plan
// cards (onReady). Shown only to people with no active plan.
export function InviteCode({ onStarted, onReady, initial = '' }: {
  onStarted: (ends: string) => void; onReady: (r: ReadyInvite) => void; initial?: string;
}) {
  const [code, setCode] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  // From an invite link opened earlier on this device (before signing up).
  useEffect(() => { if (!initial) savedInvite().then((c) => { if (c) setCode((v) => v || c); }); }, [initial]);

  async function check() {
    if (!code.trim()) return;
    setBusy(true); setErr('');
    const { data, error } = await supabase.rpc('check_invite', { p_code: code }).maybeSingle();
    if (error || !data) { setBusy(false); return setErr(error?.message ?? 'That code doesn\'t exist. Check it and try again.'); }
    const c = data as { trial_ends: string; tier_id: string | null };
    if (!c.tier_id) { setBusy(false); return onReady({ code: code.trim().toUpperCase(), ends: c.trial_ends }); }
    // An older code that already names a plan: start it now, as before.
    const r = await supabase.rpc('redeem_invite', { p_code: code });
    setBusy(false);
    if (r.error) return setErr(r.error.message);
    setCode(''); forgetInvite(); onStarted(r.data as string);
  }

  return (
    <View style={[ui.card, { borderColor: colors.gold, borderWidth: 2, gap: 8 }]}>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.ink }}>Have a Founding Business code?</Text>
      <Text style={ui.muted}>{code && code === initial ? 'Your code is filled in. Tap Use code, then choose your plan.' : 'Enter the code Servly sent you. It works with the email you signed up with.'}</Text>
      <View style={ui.row}>
        <TextInput placeholderTextColor={colors.muted} style={[ui.field, { flex: 1, minWidth: 0 }]} placeholder="e.g. SRV-7KQ4"
          autoCapitalize="characters" autoCorrect={false} value={code} onChangeText={(v) => { setCode(v); setErr(''); }} onSubmitEditing={check} />
        <Pressable style={[ui.btn, ui.outline, { borderColor: colors.blue }]} onPress={check} disabled={busy || !code.trim()}>
          {busy ? <ActivityIndicator color={colors.blue} /> : <Text style={[ui.btnText, { color: colors.blue }]}>Use code</Text>}
        </Pressable>
      </View>
      {!!err && <Text style={ui.error}>{err}</Text>}
    </View>
  );
}
