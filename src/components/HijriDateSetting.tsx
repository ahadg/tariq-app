// The Hijri date setting: the choice itself (Calendar page, Gates of Jannah settings) and its row in Me.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useHijri, useHijriSetting } from '@/data/hijriSetting';
import { formatHijri, type HijriOffset } from '@/lib/hijri';
import { colors, fonts, radius } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { Icon, T } from './ui';

const CHOICES: { offset: HijriOffset; label: string }[] = [
  { offset: -1, label: '−1 day' },
  { offset: 0, label: 'Standard' },
  { offset: 1, label: '+1 day' },
];

export function HijriDateSetting() {
  const { offset, set } = useHijriSetting();
  const { toHijri } = useHijri();
  return (
    <View style={{ gap: 10, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="moon-waxing-crescent" size={20} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <T v="bodySm" color={colors.textMuted}>Today’s Hijri date</T>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{formatHijri(toHijri(new Date()))}</T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {CHOICES.map((c) => {
          const on = c.offset === offset;
          return (
            <Pressable
              key={c.offset}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Hijri date, ${c.label}`}
              onPress={() => set(c.offset)}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : 'transparent' }}
            >
              <T v="labelMd" color={on ? colors.gold : colors.textMuted}>{c.label}</T>
            </Pressable>
          );
        })}
      </View>
      <T v="bodySm" color={colors.textFaint}>Standard is Saudi Arabia’s Umm al-Qura calendar. If the month began a day later where you live, choose −1 day. This changes Hijri dates, events and fasting days everywhere in Tariq.</T>
    </View>
  );
}

export function HijriDateRow() {
  const [open, setOpen] = useState(false);
  const { toHijri } = useHijri();
  const today = formatHijri(toHijri(new Date()));
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Hijri date: ${today}. Change`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft, opacity: pressed ? 0.75 : 1 })}
      >
        <Icon name="moon-waxing-crescent" size={22} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <T v="bodySm" color={colors.textMuted}>Hijri date</T>
          <T v="bodyMd" numberOfLines={1} style={{ fontFamily: fonts.semibold }}>{today}</T>
        </View>
        <T v="labelMd" color={colors.gold}>Change</T>
      </Pressable>
      {open ? (
        <Sheet visible onClose={() => setOpen(false)} icon="moon-waxing-crescent" eyebrow="Me" title="Hijri date">
          <HijriDateSetting />
        </Sheet>
      ) : null}
    </>
  );
}
