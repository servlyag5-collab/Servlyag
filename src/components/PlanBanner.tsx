import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { bookingDay } from '../lib/bookings';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';
import { myTrialEnd } from '../lib/trial';
import { colors } from '../lib/theme';
import { IN_APP_BUYING, STORE_APP } from '../lib/storeBilling';

const WARN_DAYS = 5; // start warning this many days before a plan ends

// Warns merchants (people with listings) when their plan is about to end, or has ended.
export function PlanBanner() {
  const session = useSession();
  const uid = session?.user.id;
  const [state, setState] = useState<{ ends: string | null; days: number; hasListings: boolean; trial: boolean; storeRenews?: boolean } | null>(null);

  useFocusEffect(useCallback(() => {
    if (!uid) return setState(null);
    Promise.all([
      supabase.from('profiles').select('plan_expires_at').eq('id', uid).maybeSingle(),
      supabase.from('services').select('id', { count: 'exact', head: true }).eq('merchant_id', uid).is('deleted_at', null),
      myTrialEnd(uid),
      STORE_APP ? supabase.from('store_subscriptions').select('will_renew,status').eq('merchant_id', uid).maybeSingle() : Promise.resolve({ data: null }),
    ]).then(([p, c, trialEnd, ss]) => {
      const ends = (p.data?.plan_expires_at as string | null) ?? null;
      const days = ends ? Math.ceil((new Date(ends).getTime() - Date.now()) / 86_400_000) : -1;
      // A free trial with no paid time after it ends at the same moment as the plan.
      const trial = !!ends && !!trialEnd && new Date(trialEnd).getTime() >= new Date(ends).getTime();
      const storeRenews = !!(ss.data as { will_renew?: boolean; status?: string } | null)?.will_renew && (ss.data as { status?: string }).status === 'active';
      setState({ ends, days, hasListings: (c.count ?? 0) > 0, trial, storeRenews });
    });
  }, [uid]));

  if (!state?.hasListings || state.storeRenews) return null;
  const offer = !STORE_APP || IN_APP_BUYING; // the phone apps may only point to buying when it happens in the app
  const expired = !state.ends || state.days <= 0;
  if (!expired && state.days > WARN_DAYS) return null;

  const text = expired
    ? 'Your plan has ended, so customers can\'t see your listings.'
    : `Your ${state.trial ? 'free trial' : 'plan'} ends on ${bookingDay(state.ends!)} (in ${state.days} day${state.days === 1 ? '' : 's'}).${offer ? ` ${state.trial ? 'Choose a plan' : 'Renew'} to keep your listings visible.` : ''}`;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 2,
      borderColor: expired ? colors.red : colors.gold, backgroundColor: expired ? '#FDECEE' : '#FFFBEA' }}>
      <Text style={{ flex: 1, color: colors.ink, fontWeight: '700', lineHeight: 21 }}>{text}</Text>
      {offer && <Pressable onPress={() => router.push('/plan')} style={{ backgroundColor: colors.blue, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>{state.trial ? 'Choose a plan' : 'Renew'}</Text>
      </Pressable>}
    </View>
  );
}
