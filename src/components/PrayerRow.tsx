import { Pressable, View } from 'react-native';
import type { Prayer, PrayerState } from '@/data/mock';
import { colors, radius } from '@/theme/tokens';
import { Card, GhostButton, Icon, type IconName, Pill, Row, T } from './ui';

const ICONS: Record<Prayer['id'], IconName> = {
  fajr: 'weather-sunset-up',
  dhuhr: 'white-balance-sunny',
  asr: 'weather-partly-cloudy',
  maghrib: 'weather-sunset-down',
  isha: 'weather-night',
};

/** Stateful prayer tile shared by Home ("lanterns") and Prayer ("horizon"). */
export function PrayerRow({
  prayer,
  state,
  description,
  onLog,
}: {
  prayer: Prayer;
  state: PrayerState;
  description: string;
  onLog: () => void;
}) {
  const variant = state === 'active' ? 'gold' : state === 'done' ? 'emerald' : state === 'missed' ? 'ember' : 'glass';
  const tint = state === 'done' ? colors.emeraldBright : state === 'active' ? colors.gold : state === 'missed' ? colors.ember : colors.textMuted;

  return (
    <Card variant={variant} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }, state === 'active' && { borderLeftWidth: 4, borderLeftColor: colors.gold }]}>
      <View style={{ width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)' }}>
        <Icon name={ICONS[prayer.id]} size={22} color={tint} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          <T v="headlineSm" color={state === 'upcoming' ? colors.textMuted : colors.text}>{prayer.name}</T>
          <T v="bodySm" color={colors.textFaint}>{prayer.arabic}</T>
          {state === 'active' ? <Pill label="Now active" tone="gold" /> : null}
          {state === 'missed' ? <Pill label="Overdue" tone="ember" /> : null}
        </Row>
        <T v="bodySm" color={colors.textMuted} numberOfLines={2}>{prayer.time} · {description}</T>
      </View>
      {state === 'done' ? (
        <Icon name="check-circle" size={24} color={colors.emeraldBright} />
      ) : state === 'active' || state === 'missed' ? (
        <GhostButton label={state === 'missed' ? 'Qada' : 'Log'} tone={state === 'missed' ? 'ember' : 'gold'} onPress={onLog} />
      ) : (
        <Pressable hitSlop={8}>
          <Icon name="bell-outline" size={20} color={colors.textFaint} />
        </Pressable>
      )}
    </Card>
  );
}
