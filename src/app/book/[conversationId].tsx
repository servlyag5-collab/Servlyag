import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimePicker, type Pick } from '../../components/DateTimePicker';
import { WideSplit } from '../../components/WideSplit';
import { TopBar } from '../../components/Menu';
import { antigua, bookingDay, bookingWhen, clock, dayKeyOf, fromAntigua, hasBookingApp, holdsTime, sameDay } from '../../lib/bookings';
import { formatPrice } from '../../lib/price';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';
import { customerName } from '../../lib/names';
import { colors, ui } from '../../lib/theme';
import { PinLoader } from '../../components/PinLoader';

// The merchant's other bookings (all their listings), for the same-day warning.
type Mine = {
  id: string; starts_at: string; status: 'pending' | 'confirmed' | 'declined' | 'cancelled'; services: { title: string } | null;
  customer: { display_name: string; screen_name: string } | null; conversations: { customer_as_business: boolean } | null;
};

type Conv = { merchant_id: string; services: { title: string } | null; customer_as_business: boolean; customer: { display_name: string; screen_name: string } | null };

// The merchant books the customer from their chat: pick a date and time, then send for confirmation.
export default function BookCustomer() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const session = useSession();
  const uid = session?.user.id;
  const [c, setC] = useState<Conv | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [when, setWhen] = useState<Pick>(null);
  const [note, setNote] = useState('');
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [mine, setMine] = useState<Mine[]>([]);
  const [clash, setClash] = useState<Mine[] | null>(null); // the same-day pop-up, while open

  useEffect(() => {
    if (!uid) return;
    supabase.from('conversations').select('merchant_id,customer_as_business,services(title),customer:profiles!customer_id(display_name,screen_name)').eq('id', conversationId).maybeSingle()
      .then(({ data }) => setC(data as unknown as Conv | null));
    hasBookingApp().then(setAllowed);
    // Owner 2026-11-28: one calendar across all of a merchant's listings. From a day ago on (today's can still clash).
    supabase.from('bookings')
      .select('id,starts_at,status,services(title),customer:profiles!customer_id(display_name,screen_name),conversations(customer_as_business)')
      .eq('merchant_id', uid).in('status', ['pending', 'confirmed']).gte('starts_at', new Date(Date.now() - 86400_000).toISOString())
      .then(({ data }) => setMine((data ?? []) as unknown as Mine[]));
  }, [conversationId, uid]);
  const busyDays = new Set(mine.filter((b) => holdsTime(b)).map((b) => dayKeyOf(b.starts_at)));

  const ready = !!when && when.h >= 0;
  const startsAt = ready ? fromAntigua(when!.y, when!.m, when!.d, when!.h, when!.min) : null;

  // Send pressed: first warn when another booking (any listing) is on the same day. anyway = "Book anyway".
  async function send(anyway = false) {
    if (!startsAt) return setMsg('Choose a date and a time.');
    if (price.trim() && isNaN(Number(price))) return setMsg('Price must be a number.');
    const others = sameDay(mine, startsAt);
    if (!anyway && others.length) return setClash(others);
    setBusy(true); setMsg('');
    const { error } = await supabase.from('bookings').insert({
      conversation_id: conversationId, starts_at: startsAt, note: note.trim(), price: price.trim() ? Number(price) : null,
    });
    setBusy(false);
    setClash(null);
    if (error) return setMsg(error.message);
    router.back(); // back to the chat, where the booking card now waits for the customer
  }

  const iAmMerchant = !!c && c.merchant_id === uid;
  return (
    <SafeAreaView style={ui.screen}>
      <ScrollView contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled">
        <TopBar />
        <WideSplit>
        <Text style={ui.h1}>Book this customer</Text>
        {(!c || allowed === null) ? <PinLoader /> : !iAmMerchant ? (
          <Text style={ui.muted}>Only the merchant can book from this chat.</Text>
        ) : !allowed ? (
          <View style={ui.card}>
            <Text style={ui.h2}>Upgrade to bookings</Text>
            <Text style={ui.muted}>Book this customer right here and fill your calendar without back-and-forth messages. Included with Business, or +25 XCD a month on Starter and Growth.</Text>
            <Pressable style={[ui.btn, ui.primary]} onPress={() => router.push('/plan')}><Text style={[ui.btnText, { color: '#fff' }]}>See plans</Text></Pressable>
          </View>
        ) : (
          <>
            <View style={{ gap: 2 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>{customerName(c.customer, c.customer_as_business)}</Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.blue }}>{c.services?.title ?? 'Your listing'}</Text>
            </View>
            <View style={ui.card}>
              <DateTimePicker value={when} onChange={(v) => { setWhen(v); setMsg(''); }} busyDays={busyDays} />
            </View>
            <View style={ui.card}>
              <TextInput placeholderTextColor={colors.muted} style={[ui.field, { height: 90, paddingTop: 14, textAlignVertical: 'top' }]} multiline maxLength={500}
                placeholder="Note for the customer (optional), e.g. Wash, cut and style" value={note} onChangeText={setNote} />
              <TextInput placeholderTextColor={colors.muted} style={ui.field} placeholder="Price in EC$ (optional)" keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
            </View>
            {ready && (
              <View style={[ui.card, { borderColor: colors.blue, borderWidth: 2 }]}>
                <Text style={{ color: colors.blue, fontWeight: '800', letterSpacing: 2, fontSize: 12 }}>THE CUSTOMER WILL BE ASKED TO CONFIRM</Text>
                <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>{bookingWhen(startsAt!)}</Text>
                {!!note.trim() && <Text style={ui.muted}>{note.trim()}</Text>}
                {!!price.trim() && !isNaN(Number(price)) && <Text style={{ fontWeight: '800', color: colors.blue }}>{formatPrice(Number(price))}</Text>}
              </View>
            )}
            {!!msg && <Text style={ui.error}>{msg}</Text>}
            <Pressable style={[ui.btn, ui.primary, !ready && { opacity: 0.5 }]} onPress={() => send()} disabled={busy || !ready}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={[ui.btnText, { color: '#fff' }]}>Send for confirmation</Text>}
            </Pressable>
          </>
        )}
        </WideSplit>
      </ScrollView>
      <Modal visible={!!clash} transparent animationType="fade" onRequestClose={() => setClash(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(20,33,43,0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <View style={[ui.card, { width: '100%', maxWidth: 440, gap: 12 }]} accessibilityViewIsModal>
            <Text style={ui.h2}>You're already booked on {startsAt ? bookingDay(startsAt) : 'this day'}</Text>
            {clash?.map((b) => {
              const a = antigua(b.starts_at);
              return (
                <Text key={b.id} style={{ color: colors.ink, fontSize: 15, lineHeight: 21 }}>
                  <Text style={{ fontWeight: '800' }}>{clock(a.h, a.min)}</Text>
                  {`  ${b.services?.title ?? 'Booking'}, ${b.status === 'confirmed' ? 'confirmed' : 'waiting for the customer'}, with ${customerName(b.customer, !!b.conversations?.customer_as_business)}`}
                </Text>
              );
            })}
            <Text style={ui.muted}>If both fit, you can still book {when && when.h >= 0 ? clock(when.h, when.min) : 'this time'}. Or choose another day or time.</Text>
            <Pressable style={[ui.btn, ui.primary]} onPress={() => send(true)} disabled={busy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={[ui.btnText, { color: '#fff' }]}>Book anyway</Text>}
            </Pressable>
            <Pressable style={[ui.btn, { borderWidth: 1, borderColor: colors.border }]} onPress={() => { setClash(null); setWhen(when ? { ...when, h: -1 } : null); }}>
              <Text style={ui.btnText}>Choose another day or time</Text>
            </Pressable>
            <Pressable style={ui.btn} onPress={() => { setClash(null); router.back(); }}>
              <Text style={[ui.btnText, { color: colors.red }]}>Cancel this booking</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
