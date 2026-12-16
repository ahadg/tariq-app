// Corrections to today's prayer times, used in Prayer settings and in the setup:
// a minute at a time with − and +, or any time at all by tapping the time itself.
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { PRAYERS } from '@/data/mock';
import { crossedTimes, timesFor, usePrayerSettings, type PrayerId } from '@/data/prayerSettings';
import { fmtMinutes, useClockFormat } from '@/lib/timeFormat';
import { colors, radius } from '@/theme/tokens';
import { PRAYER_ICONS } from './PrayerRow';
import { TimeSheet } from './TimeSheet';
import { ClockTime, GhostButton, Icon, type IconName, Inset, Row, T } from './ui';

type TimeId = PrayerId | 'sunrise';
const ROWS: { id: TimeId; name: string; icon: IconName }[] = [
  { id: 'fajr', name: 'Fajr', icon: PRAYER_ICONS.fajr },
  { id: 'sunrise', name: 'Sunrise', icon: 'weather-sunny' },
  ...PRAYERS.slice(1).map((p) => ({ id: p.id, name: p.name, icon: PRAYER_ICONS[p.id] })),
];
const NONE = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };

/** "+45 min", "-1h 20m" */
export function offsetLabel(m: number) {
  const a = Math.abs(m);
  const sign = m > 0 ? '+' : m < 0 ? '-' : '';
  return a < 60 ? `${sign}${a} min` : `${sign}${Math.floor(a / 60)}h${a % 60 ? ` ${a % 60}m` : ''}`;
}

function Stepper({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const btn = (icon: IconName, delta: number, a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${a11y}`} hitSlop={6} onPress={() => onChange(value + delta)} style={({ pressed }) => ({ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.goldSoft : colors.glassStroke })}>
      <Icon name={icon} size={14} color={colors.text} />
    </Pressable>
  );
  return (
    <Row gap={6}>
      {btn('minus', -1, 'one minute earlier')}
      <T v="labelMd" numberOfLines={1} fit color={value ? colors.gold : colors.textFaint} style={{ width: 62, textAlign: 'center', letterSpacing: 0, fontVariant: ['tabular-nums'] }}>{offsetLabel(value)}</T>
      {btn('plus', 1, 'one minute later')}
    </Row>
  );
}

/** Type the exact time for one prayer. */
function ExactTime({ row, time, offset, onSave, onClose }: { row: (typeof ROWS)[number]; time: number; offset: number; onSave: (offset: number) => void; onClose: () => void }) {
  const h12 = useClockFormat((c) => c.h12);
  return (
    <TimeSheet
      title={row.name}
      icon={row.icon}
      time={((time % 1440) + 1440) % 1440}
      note={`Calculated: ${fmtMinutes(time - offset, h12)}. Your change is kept each day, so the time still moves with the sun.`}
      onSave={(picked) => onSave(offset + picked - time)}
      onClose={onClose}
    >
      {offset ? (
        <GhostButton
          label="Use the calculated time"
          icon="restore"
          onPress={() => {
            onSave(0);
            onClose();
          }}
        />
      ) : null}
    </TimeSheet>
  );
}

export function AdjustTimes() {
  const s = usePrayerSettings();
  const h12 = useClockFormat((c) => c.h12);
  const today = useMemo(() => timesFor(new Date(), s), [s]);
  const [open, setOpen] = useState<TimeId | null>(null);
  const row = ROWS.find((r) => r.id === open);
  const changed = Object.values(s.offsets).some(Boolean);
  const crossed = changed ? crossedTimes(today) : [];
  return (
    <View style={{ gap: 4 }}>
      {ROWS.map((r) => (
        <Row key={r.id} gap={8} style={{ paddingVertical: 4 }}>
          <Icon name={r.icon} size={18} color={r.id === 'sunrise' ? colors.textMuted : colors.gold} />
          <T v="bodyMd" numberOfLines={1} color={r.id === 'sunrise' ? colors.textMuted : colors.text} style={{ flex: 1 }}>{r.name}</T>
          <Pressable accessibilityRole="button" accessibilityLabel={`${r.name}: set the exact time`} hitSlop={6} onPress={() => setOpen(r.id)} style={({ pressed }) => ({ paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: pressed ? colors.goldSoft : 'transparent' })}>
            <ClockTime minutes={today[r.id]} v="headlineSm" style={{ fontSize: 16, minWidth: 48, textAlign: 'center' }} />
          </Pressable>
          <Stepper label={r.name} value={s.offsets[r.id]} onChange={(v) => s.setOffset(r.id, v)} />
        </Row>
      ))}
      {crossed.length ? (
        <Inset style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
          <Icon name="information-outline" size={18} color={colors.sand} />
          <View style={{ flex: 1, gap: 4 }}>
            {crossed.map((c) => (
              <T key={c.early} v="bodySm" color={colors.sand}>
                {c.early} ({fmtMinutes(c.earlyAt, h12)}) is now {c.earlyAt === c.lateAt ? 'at the same time as' : 'after'} {c.late} ({fmtMinutes(c.lateAt, h12)}).
              </T>
            ))}
            <T v="bodySm" color={colors.textMuted}>Is that what you meant? Tariq follows the times you set, in the order they come.</T>
          </View>
        </Inset>
      ) : null}
      {changed ? (
        <Pressable accessibilityRole="button" onPress={() => s.set({ offsets: NONE })} style={{ alignSelf: 'flex-end', paddingVertical: 6 }}>
          <T v="labelMd" color={colors.gold}>Clear adjustments</T>
        </Pressable>
      ) : null}
      {row ? <ExactTime key={row.id} row={row} time={today[row.id]} offset={s.offsets[row.id]} onSave={(o) => s.setOffset(row.id, o)} onClose={() => setOpen(null)} /> : null}
    </View>
  );
}
