// Building blocks shared by the settings sheets (Azkar, Jannah).
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { colors, fonts, radius } from '@/theme/tokens';
import { TimeSheet } from './TimeSheet';
import { ClockTime, Icon, type IconName, T } from './ui';
import { fmtTime } from '@/lib/timeFormat';

export function SheetLabel({ children }: { children: string }) {
  return <T v="labelXs" color={colors.gold} style={{ marginTop: 14, marginBottom: 2 }}>{children}</T>;
}

export type TimePreset = { label: string; time: string };

/** A reminder card: icon, title, switch, and when on, the time (tap it for the clock) with quick picks. */
export function ReminderCard({ title, icon, tint, enabled, time, presets, onToggle, onTime }: { title: string; icon: IconName; tint: [string, string]; enabled: boolean; time: string; presets: TimePreset[]; onToggle: (v: boolean) => void; onTime: (t: string) => void }) {
  const [picking, setPicking] = useState(false);
  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: enabled ? `${tint[1]}88` : colors.glassStroke, backgroundColor: enabled ? 'rgba(16,27,49,0.85)' : colors.glass1, padding: 12, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <LinearGradient colors={enabled ? tint : ['#2A3550', '#1B2438']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={22} color={enabled ? colors.onGold : colors.textMuted} />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{title}</T>
          <T v="bodySm" color={enabled ? tint[0] : colors.textFaint}>{enabled ? `Every day at ${fmtTime(time)}` : 'Reminder off'}</T>
        </View>
        <Switch accessibilityLabel={`${title} reminder`} value={enabled} onValueChange={onToggle} trackColor={{ true: tint[1], false: '#333' }} />
      </View>
      {enabled ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${title}: ${fmtTime(time)}, change the time`} hitSlop={6} onPress={() => setPicking(true)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, borderColor: `${tint[1]}66`, backgroundColor: pressed ? colors.goldSoft : 'rgba(255,255,255,0.03)' })}>
            <Icon name="clock-edit-outline" size={16} color={tint[0]} />
            <ClockTime time={time} v="headlineSm" style={{ fontSize: 16, lineHeight: 20, textAlign: 'center' }} color={tint[0]} />
          </Pressable>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {presets.map((p) => {
              const on = p.time === time;
              return (
                <Pressable key={p.label} accessibilityRole="button" accessibilityLabel={`${p.label}, ${fmtTime(p.time)}`} onPress={() => onTime(p.time)} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: on ? tint[1] : colors.glassStrokeStrong, backgroundColor: on ? `${tint[1]}33` : 'transparent' }}>
                  <T v="labelMd" style={{ fontSize: 11, lineHeight: 14 }} color={on ? tint[0] : colors.textMuted}>{p.label}</T>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      {picking ? <TimeSheet dial title={title} icon={icon} time={timeToMinutes(time)} note="Drag the clock, or type the exact minute." onSave={(m) => onTime(minutesToTime(m))} onClose={() => setPicking(false)} /> : null}
    </View>
  );
}

export function ToggleRow({ icon, title, sub, value, onChange }: { icon: IconName; title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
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
