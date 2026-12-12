// Hifz (memorising) setup: choose a range of ayat, how many times each ayah
// repeats, how many times the whole range repeats, a pause to recite it back,
// and whether to hide the text to test yourself.
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { REVISION_TIMES, nextToRevise, rangeLabel, useHifz } from '@/data/hifz';
import { surahByNumber } from '@/data/quran';
import { canScheduleReminders } from '@/lib/dailyReminder';
import { HIFZ_EACH, HIFZ_PAUSE, HIFZ_ROUNDS, useReaderSettings } from '@/data/readerSettings';
import { colors, radius } from '@/theme/tokens';
import { Step } from './KhatamSettings';
import { SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { GhostButton, GoldButton, Row, T } from './ui';
import { fmtTime } from '@/lib/timeFormat';

export type HifzRange = { from: number; to: number };

function Chips({ values, value, label, onChange }: { values: number[]; value: number; label: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <Row gap={6}>
      {values.map((v) => {
        const on = v === value;
        return (
          <Pressable key={v} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onChange(v)} style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : 'transparent' }}>
            <T v="labelMd" color={on ? colors.gold : colors.textMuted}>{label(v)}</T>
          </Pressable>
        );
      })}
    </Row>
  );
}

function AyahStepper({ title, value, min, max, onChange }: { title: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 6, padding: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: colors.glass1 }}>
      <T v="labelXs" color={colors.textFaint}>{title}</T>
      <Row gap={10}>
        <Step icon="minus" label={`${title} earlier`} onPress={() => onChange(Math.max(min, value - 1))} />
        <T v="headlineMd" style={{ minWidth: 40, textAlign: 'center' }}>{value}</T>
        <Step icon="plus" label={`${title} later`} onPress={() => onChange(Math.min(max, value + 1))} />
      </Row>
    </View>
  );
}

export function HifzSheet({ visible, onClose, surah, surahName, total, start, onStart }: { visible: boolean; onClose: () => void; surah: number; surahName: string; total: number; start: number; onStart: (r: HifzRange) => void }) {
  const r = useReaderSettings();
  const h = r.hifz;
  const setH = (patch: Partial<typeof h>) => r.set({ hifz: { ...h, ...patch } });
  const [range, setRange] = useState<HifzRange>({ from: start, to: Math.min(total, start + 2) });
  useEffect(() => {
    if (visible) setRange({ from: start, to: Math.min(total, start + 2) });
  }, [visible, start, total]);
  const count = range.to - range.from + 1;
  const plays = count * h.each * (h.rounds || 1);
  const hz = useHifz();
  const learned = hz.memorised[surah] ?? [];
  const rangeDone = learned.filter((a) => a >= range.from && a <= range.to).length === count;
  const next = nextToRevise(hz);

  return (
    <Sheet visible={visible} onClose={onClose} icon="brain" eyebrow="Hifz mode" title="Memorise ayat">
      <View style={{ gap: 4, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.emeraldStroke, backgroundColor: colors.emeraldSoft }}>
        <T v="labelMd" color={colors.emeraldBright}>{learned.length ? `${learned.length} of ${total} ayat memorised${learned.length === total ? ' · whole surah ✓' : ''}` : 'Nothing marked as memorised yet'}</T>
        <T v="bodySm" color={colors.textMuted}>{learned.length ? `Memorised: ${rangeLabel(learned)}` : 'Tick the ✓ badge on an ayah in the reader, or mark the range below once you know it.'}</T>
      </View>

      <SheetLabel>{`Ayat of ${surahName}`}</SheetLabel>
      <Row gap={8}>
        <AyahStepper title="From ayah" value={range.from} min={1} max={total} onChange={(from) => setRange({ from, to: Math.max(from, range.to) })} />
        <AyahStepper title="To ayah" value={range.to} min={1} max={total} onChange={(to) => setRange({ from: Math.min(range.from, to), to })} />
      </Row>

      <SheetLabel>Repeat each ayah</SheetLabel>
      <Chips values={HIFZ_EACH} value={h.each} label={(v) => `${v}×`} onChange={(each) => setH({ each })} />

      <SheetLabel>Repeat the whole range</SheetLabel>
      <Chips values={HIFZ_ROUNDS} value={h.rounds} label={(v) => (v ? `${v}×` : '∞')} onChange={(rounds) => setH({ rounds })} />

      <SheetLabel>Pause after each ayah</SheetLabel>
      <Chips values={HIFZ_PAUSE} value={h.pause} label={(v) => (v ? `${v}s` : 'None')} onChange={(pause) => setH({ pause })} />
      <T v="bodySm" color={colors.textFaint}>Time to recite the ayah back before it plays again.</T>

      <ToggleRow icon="eye-off-outline" title="Hide the text" sub="Recite from memory, then tap an ayah to check it" value={h.hide} onChange={(hide) => setH({ hide })} />

      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
        {count} {count === 1 ? 'ayah' : 'ayat'} · each {h.each}× · {h.rounds ? `${plays} plays in all` : 'repeats until you stop'}. Hifz plays the Arabic recitation only.
      </T>
      <GoldButton label="Start memorising" icon="play" onPress={() => onStart(range)} />
      <GhostButton label={rangeDone ? 'This range is memorised ✓' : `Mark ayat ${range.from}–${range.to} as memorised`} icon="check-decagram" tone="emerald" onPress={() => !rangeDone && hz.markRange(surah, range.from, range.to)} />

      <SheetLabel>Revision reminder</SheetLabel>
      <ToggleRow icon="bell-ring-outline" title="Remind me to revise every day" sub={next ? `Next: ${surahByNumber(next.surah).name}, ${rangeLabel(next.ayat)}` : 'Starts once you mark some ayat as memorised'} value={hz.reminder.enabled} onChange={(enabled) => hz.setReminder({ enabled })} />
      {hz.reminder.enabled ? (
        <Chips values={REVISION_TIMES.map((_, i) => i)} value={REVISION_TIMES.indexOf(hz.reminder.time)} label={(i) => fmtTime(REVISION_TIMES[i])} onChange={(i) => hz.setReminder({ time: REVISION_TIMES[i] })} />
      ) : null}
      <T v="bodySm" color={colors.textFaint}>Each day it names the surah you revised longest ago, and opens it when tapped.{canScheduleReminders ? '' : ' Reminders work in the mobile app; here they are only saved.'}</T>
    </Sheet>
  );
}
