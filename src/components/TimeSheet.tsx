// Choose any time of day, to the minute: type it, or (with `dial`) drag the clock.
import { type ReactNode, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, TextInput } from 'react-native';
import { minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { fmtMinutes, useClockFormat } from '@/lib/timeFormat';
import { colors, fonts, radius } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { TimeDial } from './TimeDial';
import { GhostButton, GoldButton, type IconName, Row, T } from './ui';

const pad = (n: number) => String(n).padStart(2, '0');

/** Mount it to open it. `time` and `onSave` are minutes after midnight, 0 to 1439. */
export function TimeSheet({ title, icon, time, note, dial, onSave, onClose, children }: { title: string; icon: IconName; time: number; note: string; /** show the clock above the typing fields */ dial?: boolean; onSave: (minutes: number) => void; onClose: () => void; children?: ReactNode }) {
  const h12 = useClockFormat((c) => c.h12);
  const hourText = (min: number) => (h12 ? String(Math.floor(min / 60) % 12 || 12) : pad(Math.floor(min / 60)));
  const [h, setH] = useState(hourText(time));
  const [m, setM] = useState(pad(time % 60));
  const [pm, setPm] = useState(time >= 720);

  // The clock makes room while the keyboard is up.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => subs.forEach((s) => s.remove());
  }, []);

  // Tapping a field clears it for typing, with the old value shown faintly. Left empty, the old value still counts.
  const [before, setBefore] = useState({ hour: h, minutes: m });
  const minutes = useRef<ComponentRef<typeof TextInput>>(null);
  const hh = Number(h || before.hour);
  const mm = Number(m || before.minutes);
  const ok = mm < 60 && (h12 ? hh >= 1 && hh <= 12 : hh < 24);
  const picked = h12 ? (hh % 12) * 60 + (pm ? 720 : 0) + mm : hh * 60 + mm;
  const fromDial = (t: string) => {
    const min = timeToMinutes(t);
    setH(hourText(min));
    setM(pad(min % 60));
    setPm(min >= 720);
  };
  const field = (value: string, set: (v: string) => void, label: 'hour' | 'minutes') => (
    <TextInput
      ref={label === 'minutes' ? minutes : undefined}
      accessibilityLabel={`${title} ${label}`}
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
    <Sheet visible onClose={onClose} icon={icon} eyebrow="Set the time" title={title}>
      {dial && !typing ? <TimeDial size={270} time={minutesToTime(ok ? picked : time)} onChange={fromDial} /> : null}
      <Row gap={10} style={{ justifyContent: 'center', paddingVertical: 12 }}>
        {field(h, setH, 'hour')}
        <T v="headlineLg">:</T>
        {field(m, setM, 'minutes')}
        {h12 ? <GhostButton label={pm ? 'PM' : 'AM'} tone="gold" onPress={() => setPm(!pm)} /> : null}
      </Row>
      <T v="bodySm" color={ok ? colors.textMuted : colors.sand} style={{ textAlign: 'center' }}>
        {ok ? note : h12 ? 'Type an hour from 1 to 12 and minutes from 00 to 59.' : 'Type an hour from 0 to 23 and minutes from 00 to 59.'}
      </T>
      <GoldButton
        label={ok ? `Set ${title} to ${fmtMinutes(picked, h12)}` : 'Set time'}
        icon="check"
        disabled={!ok}
        onPress={() => {
          onSave(picked);
          onClose();
        }}
      />
      {children}
    </Sheet>
  );
}
