// Building blocks shared by the settings sheets (Azkar, Jannah).
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Switch, View } from 'react-native';
import { minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { colors, fonts, radius } from '@/theme/tokens';
import { ClockTime, Icon, type IconName, T } from './ui';
import { fmtTime } from '@/lib/timeFormat';

export function SheetLabel({ children }: { children: string }) {
  return <T v="labelXs" color={colors.gold} style={{ marginTop: 14, marginBottom: 2 }}>{children}</T>;
}

function StepButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => ({ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.goldSoft : colors.glassStroke })}>
      <Icon name={icon} size={14} color={colors.text} />
    </Pressable>
  );
}

export type TimePreset = { label: string; time: string };

/** A reminder card: icon, title, switch, and when on, a compact − time + with quick picks. */
export function ReminderCard({ title, icon, tint, enabled, time, presets, onToggle, onTime }: { title: string; icon: IconName; tint: [string, string]; enabled: boolean; time: string; presets: TimePreset[]; onToggle: (v: boolean) => void; onTime: (t: string) => void }) {
  const shift = (delta: number) => onTime(minutesToTime(timeToMinutes(time) + delta));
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 3, borderRadius: radius.full, borderWidth: 1, borderColor: `${tint[1]}66`, backgroundColor: 'rgba(255,255,255,0.03)' }}>
            <StepButton icon="minus" label="15 minutes earlier" onPress={() => shift(-15)} />
            <ClockTime time={time} v="headlineSm" style={{ fontSize: 16, lineHeight: 20, minWidth: 64, textAlign: 'center' }} color={tint[0]} />
            <StepButton icon="plus" label="15 minutes later" onPress={() => shift(15)} />
          </View>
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
