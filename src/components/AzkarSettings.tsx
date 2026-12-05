// Azkar settings sheet: daily reminders per set, reading and counting preferences.
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { AZKAR } from '@/data/azkar';
import { ARABIC_SIZES, REMINDER_SETS, canScheduleReminders, useAzkarSettings, type ArabicSize, type ReminderSet } from '@/data/azkarSettings';
import { minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { colors, fonts, radius } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { Icon, type IconName, T } from './ui';

const TINTS: Record<string, [string, string]> = {
  morning: ['#FDBA74', '#F59E0B'],
  evening: ['#F9A8D4', '#A78BFA'],
  sleep: ['#93C5FD', '#6366F1'],
};

function Label({ children }: { children: string }) {
  return <T v="labelXs" color={colors.gold} style={{ marginTop: 14, marginBottom: 2 }}>{children}</T>;
}

function StepButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => ({ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.goldSoft : colors.glassStroke })}>
      <Icon name={icon} size={14} color={colors.text} />
    </Pressable>
  );
}

function ReminderCard({ set }: { set: ReminderSet }) {
  const s = useAzkarSettings();
  const r = s.reminder(set.id);
  const icon = AZKAR.find((c) => c.id === set.id)?.icon ?? 'bell-outline';
  const tint = TINTS[set.id] ?? [colors.goldBright, colors.gold];
  const shift = (delta: number) => s.setReminder(set.id, { time: minutesToTime(timeToMinutes(r.time) + delta) });

  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: r.enabled ? `${tint[1]}88` : colors.glassStroke, backgroundColor: r.enabled ? 'rgba(16,27,49,0.85)' : colors.glass1, padding: 12, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <LinearGradient colors={r.enabled ? tint : ['#2A3550', '#1B2438']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={22} color={r.enabled ? colors.onGold : colors.textMuted} />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{set.title}</T>
          <T v="bodySm" color={r.enabled ? tint[0] : colors.textFaint}>{r.enabled ? `Every day at ${r.time}` : 'Reminder off'}</T>
        </View>
        <Switch accessibilityLabel={`${set.title} reminder`} value={r.enabled} onValueChange={(v) => s.setReminder(set.id, { enabled: v })} trackColor={{ true: tint[1], false: '#333' }} />
      </View>
      {r.enabled ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {/* Compact stepper: − 05:08 + */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 3, borderRadius: radius.full, borderWidth: 1, borderColor: `${tint[1]}66`, backgroundColor: 'rgba(255,255,255,0.03)' }}>
            <StepButton icon="minus" label="15 minutes earlier" onPress={() => shift(-15)} />
            <T v="headlineSm" style={{ fontSize: 16, lineHeight: 20, fontVariant: ['tabular-nums'], minWidth: 44, textAlign: 'center' }} color={tint[0]}>{r.time}</T>
            <StepButton icon="plus" label="15 minutes later" onPress={() => shift(15)} />
          </View>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {set.presets.map((p) => {
              const on = p.time === r.time;
              return (
                <Pressable key={p.label} accessibilityRole="button" accessibilityLabel={`${p.label}, ${p.time}`} onPress={() => s.setReminder(set.id, { time: p.time })} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: on ? tint[1] : colors.glassStrokeStrong, backgroundColor: on ? `${tint[1]}33` : 'transparent' }}>
                  <T v="labelMd" style={{ fontSize: 11, lineHeight: 14 }} color={on ? tint[0] : colors.textMuted}>{p.label}</T>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function ToggleRow({ icon, title, sub, value, onChange }: { icon: IconName; title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
      <Icon name={icon} size={20} color={colors.gold} />
      <View style={{ flex: 1 }}>
        <T v="bodyMd">{title}</T>
        <T v="bodySm" color={colors.textMuted}>{sub}</T>
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: colors.emerald, false: '#333' }} />
    </View>
  );
}

export function AzkarSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useAzkarSettings();
  const on = REMINDER_SETS.filter((r) => s.reminder(r.id).enabled).length;

  return (
    <Sheet visible={visible} onClose={onClose} icon="cog-outline" eyebrow="Azkar settings" title={on ? `${on} daily reminder${on > 1 ? 's' : ''} on` : 'Reminders and reading'}>
      <Label>Daily reminders</Label>
      {REMINDER_SETS.map((set) => (
        <ReminderCard key={set.id} set={set} />
      ))}
      <ToggleRow icon="bell-ring-outline" title="Remind me when I start a set" sub="Turns on a reminder the first time you read morning, evening or sleep azkar" value={s.autoReminders} onChange={(v) => s.setPref('autoReminders', v)} />
      <ToggleRow icon="volume-high" title="Reminder sound" sub="Off shows a silent notification" value={s.reminderSound} onChange={(v) => s.setPref('reminderSound', v)} />
      {!canScheduleReminders ? <T v="bodySm" color={colors.textFaint}>On the web preview reminders are saved only. On the phone they arrive as daily notifications.</T> : null}

      <Label>Reading</Label>
      <View style={{ gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="format-size" size={20} color={colors.gold} />
          <T v="bodyMd" style={{ flex: 1 }}>Arabic text size</T>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(Object.keys(ARABIC_SIZES) as ArabicSize[]).map((k) => {
            const active = s.arabicSize === k;
            return (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: active }} accessibilityLabel={`${k} Arabic text`} onPress={() => s.setPref('arabicSize', k)} style={{ flex: 1, height: 64, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: active ? colors.gold : colors.glassStrokeStrong, backgroundColor: active ? colors.goldSoft : 'transparent' }}>
                <T v="arabic" color={active ? colors.goldBright : colors.textMuted} style={{ fontSize: ARABIC_SIZES[k].fontSize, lineHeight: ARABIC_SIZES[k].fontSize + 10 }}>ذِكْر</T>
                <T v="labelXs" color={active ? colors.gold : colors.textFaint} style={{ fontSize: 9 }}>{k}</T>
              </Pressable>
            );
          })}
        </View>
      </View>
      <ToggleRow icon="alphabetical-variant" title="Show transliteration" sub="How to pronounce each dhikr" value={s.showTransliteration} onChange={(v) => s.setPref('showTransliteration', v)} />
      <ToggleRow icon="translate" title="Show translation" sub="The English meaning under the Arabic" value={s.showTranslation} onChange={(v) => s.setPref('showTranslation', v)} />

      <Label>Counting</Label>
      <ToggleRow icon="vibrate" title="Vibrate on each count" sub="A light tap, and a stronger one when a dhikr is complete" value={s.haptics} onChange={(v) => s.setPref('haptics', v)} />
    </Sheet>
  );
}
