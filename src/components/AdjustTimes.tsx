// Corrections to today's prayer times, used in Prayer settings and in the setup:
// a minute at a time with − and +, or any time at all by tapping the time itself.
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { PRAYERS } from '@/data/mock';
import { crossedTimes, timesFor, usePrayerSettings, type PrayerId } from '@/data/prayerSettings';
import { fmtMinutes, useClockFormat } from '@/lib/timeFormat';
import { colors, fonts, radius } from '@/theme/tokens';
import { PRAYER_ICONS } from './PrayerRow';
import { Sheet } from './Sheet';
import { ClockTime, GhostButton, GoldButton, Icon, type IconName, Inset, Row, T } from './ui';

type TimeId = PrayerId | 'sunrise';
const ROWS: { id: TimeId; name: string; icon: IconName }[] = [
  { id: 'fajr', name: 'Fajr', icon: PRAYER_ICONS.fajr },
  { id: 'sunrise', name: 'Sunrise', icon: 'weather-sunny' },
  ...PRAYERS.slice(1).map((p) => ({ id: p.id, name: p.name, icon: PRAYER_ICONS[p.id] })),
];
const NONE = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
const pad = (n: number) => String(n).padStart(2, '0');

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
  const now = ((time % 1440) + 1440) % 1440;
  const hour = Math.floor(now / 60);
  const [h, setH] = useState(h12 ? String(hour % 12 || 12) : pad(hour));
  const [m, setM] = useState(pad(now % 60));
  const [pm, setPm] = useState(hour >= 12);

  // Tapping a field clears it for typing, with the old value shown faintly. Left empty, the old value still counts.
  const [before, setBefore] = useState({ hour: h, minutes: m });
  const minutes = useRef<ComponentRef<typeof TextInput>>(null);
  const hh = Number(h || before.hour);
  const mm = Number(m || before.minutes);
  const ok = mm < 60 && (h12 ? hh >= 1 && hh <= 12 : hh < 24);
  const picked = h12 ? (hh % 12) * 60 + (pm ? 720 : 0) + mm : hh * 60 + mm;
  const save = (next: number) => {
    onSave(next);
    onClose();
  };
  const field = (value: string, set: (v: string) => void, label: 'hour' | 'minutes') => (
    <TextInput
      ref={label === 'minutes' ? minutes : undefined}
      accessibilityLabel={`${row.name} ${label}`}
      value={value}
      placeholder={before[label]}
      placeholderTextColor={colors.textFaint}
      onFocus={() => {
        if (value) setBefore((x) => ({ ...x, [label]: value }));
        set('');
      }}
      onBlur={() => {
        if (!value) set(before[label]);
      }}
      onChangeText={(v) => {
        const digits = v.replace(/\D/g, '').slice(0, 2);
        set(digits);
        if (label === 'hour' && digits.length === 2) minutes.current?.focus();
      }}
      keyboardType="number-pad"
      maxLength={2}
      style={{ width: 84, height: 72, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.recessed, color: colors.text, fontFamily: fonts.bold, fontSize: 34, textAlign: 'center', padding: 0 }}
    />
  );
  return (
    <Sheet visible onClose={onClose} icon={row.icon} eyebrow="Set the time" title={row.name}>
      <Row gap={10} style={{ justifyContent: 'center', paddingVertical: 12 }}>
        {field(h, setH, 'hour')}
        <T v="headlineLg">:</T>
        {field(m, setM, 'minutes')}
        {h12 ? <GhostButton label={pm ? 'PM' : 'AM'} tone="gold" onPress={() => setPm(!pm)} /> : null}
      </Row>
      <T v="bodySm" color={ok ? colors.textMuted : colors.sand} style={{ textAlign: 'center' }}>
        {ok ? `Calculated: ${fmtMinutes(time - offset, h12)}. Your change is kept each day, so the time still moves with the sun.` : h12 ? 'Type an hour from 1 to 12 and minutes from 00 to 59.' : 'Type an hour from 0 to 23 and minutes from 00 to 59.'}
      </T>
      <GoldButton label={ok ? `Set ${row.name} to ${fmtMinutes(picked, h12)}` : 'Set time'} icon="check" disabled={!ok} onPress={() => save(offset + picked - time)} />
      {offset ? <GhostButton label="Use the calculated time" icon="restore" onPress={() => save(0)} /> : null}
    </Sheet>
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
