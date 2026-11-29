import { useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DateTimePicker } from './DateTimePicker';
import { AWAY_NOTE_MAX, backLabel, dateText } from '../lib/away';
import { colors, ui } from '../lib/theme';

// "On vacation / away" (v42) on Offer a service and Edit listing, under Opening hours. One switch per listing.
// back = "YYYY-MM-DD" or '' (no date). Customers see "Away"; the listing keeps its place in search.
export function AwayEditor({ on, onOn, back, onBack, note, onNote }: {
  on: boolean; onOn: (v: boolean) => void; back: string; onBack: (v: string) => void; note: string; onNote: (v: string) => void;
}) {
  const [cal, setCal] = useState(false);
  const [y, m, d] = back ? back.split('-').map(Number) : [0, 0, 0];
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink }}>On vacation / away</Text>
          <Text style={[ui.muted, { fontSize: 14, lineHeight: 20 }]}>
            Customers still find this listing, marked "Away", and can still send you notes. Your plan keeps running.
          </Text>
        </View>
        <Switch value={on} onValueChange={onOn} trackColor={{ true: colors.blue, false: colors.border }}
          thumbColor={on ? colors.gold : '#FFFFFF'} ios_backgroundColor={colors.border}
          {...({ activeThumbColor: colors.gold } as object)} accessibilityLabel="On vacation or away" />
      </View>

      {on && (
        <View style={[ui.card, { padding: 12, gap: 10 }]}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>Back on (optional)</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Pressable onPress={() => setCal(!cal)} style={[ui.btn, ui.outline, { flexDirection: 'row', gap: 8, height: 44, paddingHorizontal: 14 }]}
              accessibilityLabel={back ? `Back on ${backLabel(back)}, change the date` : 'Pick the day you are back'}>
              <Ionicons name="calendar-outline" size={18} color={colors.blue} />
              <Text style={[ui.btnText, { color: colors.ink, fontSize: 15 }]}>{back ? backLabel(back) : 'Pick a date'}</Text>
            </Pressable>
            {!!back && (
              <Pressable onPress={() => { onBack(''); setCal(false); }} hitSlop={8}>
                <Text style={{ color: colors.red, fontWeight: '700' }}>No date</Text>
              </Pressable>
            )}
          </View>
          {cal && (
            <DateTimePicker dateOnly value={back ? { y, m: m - 1, d, h: -1, min: 0 } : null}
              onChange={(v) => { if (v) onBack(dateText(v.y, v.m, v.d)); setCal(false); }} />
          )}
          <Text style={[ui.muted, { fontSize: 13, lineHeight: 18 }]}>
            {back ? 'On that day "Away" switches off by itself.' : 'With no date, "Away" stays on until you switch it off.'}
          </Text>
          <TextInput placeholderTextColor={colors.muted} style={[ui.field, { height: 80, paddingTop: 12, textAlignVertical: 'top' }]}
            placeholder={'Short note for customers (optional), e.g. "Closed for the holidays. Booking January now!"'}
            multiline value={note} onChangeText={onNote} maxLength={AWAY_NOTE_MAX} />
          <Text style={[ui.muted, { fontSize: 13, textAlign: 'right' }]}>{note.length} of {AWAY_NOTE_MAX}</Text>
        </View>
      )}
    </View>
  );
}
