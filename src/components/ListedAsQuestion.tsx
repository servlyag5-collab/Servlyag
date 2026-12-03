import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LISTED_AS_MAX } from '../lib/names';
import { colors, ui } from '../lib/theme';

// "Listed as" (v40), asked as a question (owner 2026-12-02: testers didn't understand a plain optional box).
// Only shown from a merchant's second listing: a first listing always uses the business name.
// No = this listing uses the business name (value cleared). Yes = a name box, with a preview of the Home card line.
export function ListedAsQuestion({ business, title, value, onChange }: {
  business: string; title: string; value: string; onChange: (v: string) => void;
}) {
  const [own, setOwn] = useState(!!value.trim());
  const main = business.trim() || 'your business';
  const pick = (yes: boolean) => { setOwn(yes); if (!yes) onChange(''); };
  const option = (yes: boolean, label: string) => {
    const on = own === yes;
    return (
      <Pressable onPress={() => pick(yes)} accessibilityRole="radio" accessibilityState={{ checked: on }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: on ? 2 : 1,
          borderColor: on ? colors.blue : colors.border, backgroundColor: on ? '#EAF3FB' : colors.card }}>
        <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={colors.blue} />
        <Text style={{ flex: 1, fontSize: 15, color: colors.ink, fontWeight: on ? '700' : '500' }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>Is this listing for a different business?</Text>
      {option(false, `No, it's part of ${main}`)}
      {option(true, 'Yes, it has its own name')}
      {own && (
        <>
          <TextInput placeholderTextColor={colors.muted} style={ui.field} placeholder="Name customers will see (e.g. Celebrity Hair)"
            value={value} onChangeText={onChange} maxLength={LISTED_AS_MAX} />
          <Text style={[ui.muted, { fontSize: 14 }]}>
            Customers will see: <Text style={{ color: colors.ink, fontWeight: '700' }}>{title.trim() || 'Your service'} · {value.trim() || 'Your other business name'}</Text>
          </Text>
        </>
      )}
    </View>
  );
}
