// Quran reader settings sheet: layout, Arabic size, spacing, colour, translation.
import { Pressable, View } from 'react-native';
import { ARABIC_SIZES, arabicStyle, LINE_SPACING, TEXT_TONES, TRANSLATION_SIZES, useReaderSettings, type LineSpacing, type ReaderMode, type TextTone } from '@/data/readerSettings';
import { colors, fonts, radius } from '@/theme/tokens';
import { SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { Icon, type IconName, Row, T } from './ui';

const SAMPLE = 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ ﴿٢﴾';

function Segments<K extends string>({ value, options, onChange }: { value: K; options: [K, string, IconName?][]; onChange: (k: K) => void }) {
  return (
    <Row style={{ backgroundColor: colors.glass1, borderRadius: radius.full, padding: 4, borderWidth: 1, borderColor: colors.glassStroke }}>
      {options.map(([k, label, icon]) => (
        <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: value === k }} onPress={() => onChange(k)} style={{ flex: 1, flexDirection: 'row', gap: 6, paddingVertical: 9, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: value === k ? colors.gold : 'transparent' }}>
          {icon ? <Icon name={icon} size={16} color={value === k ? colors.onGold : colors.textMuted} /> : null}
          <T v="labelMd" color={value === k ? colors.onGold : colors.textMuted}>{label}</T>
        </Pressable>
      ))}
    </Row>
  );
}

function Stepper({ label, value, min, max, step, onChange, small, big }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; small: string; big: string }) {
  const btn = (dir: -1 | 1, text: string, size: number) => {
    const next = Math.max(min, Math.min(max, value + dir * step));
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${dir < 0 ? 'smaller' : 'larger'}`} disabled={next === value} onPress={() => onChange(next)} style={({ pressed }) => ({ width: 46, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassStrokeStrong, opacity: next === value ? 0.35 : pressed ? 0.7 : 1 })}>
        <T v="bodyMd" style={{ fontSize: size, fontFamily: fonts.semibold }}>{text}</T>
      </Pressable>
    );
  };
  const pct = (value - min) / (max - min);
  return (
    <Row gap={10}>
      {btn(-1, small, 13)}
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)' }}>
          <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: colors.gold }} />
        </View>
        <T v="labelXs" color={colors.textMuted} style={{ textAlign: 'center' }}>{label} · {value}</T>
      </View>
      {btn(1, big, 20)}
    </Row>
  );
}

export function ReaderSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const r = useReaderSettings();
  return (
    <Sheet visible={visible} onClose={onClose} icon="format-size" eyebrow="Reading settings" title="Make it easy to read">
      {/* Live preview */}
      <View style={{ padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: 'rgba(16,27,49,0.85)', gap: 6 }}>
        <T v="quran" style={{ ...arabicStyle(r), textAlign: 'right', writingDirection: 'rtl' }}>{SAMPLE}</T>
        {r.translation && r.mode === 'ayah' ? <T v="bodyMd" color={colors.textMuted} style={{ fontSize: r.translationSize, lineHeight: Math.round(r.translationSize * 1.45) }}>Praise be to Allah, Lord of the Worlds,</T> : null}
      </View>

      <SheetLabel>Layout</SheetLabel>
      <Segments<ReaderMode> value={r.mode} onChange={(mode) => r.set({ mode })} options={[['ayah', 'Ayah by ayah', 'format-list-text'], ['mushaf', 'Mushaf page', 'book-open-page-variant']]} />
      <T v="bodySm" color={colors.textFaint}>{r.mode === 'mushaf' ? 'Arabic flows page by page like a printed mushaf. Tap an ayah to bookmark, play or mark it.' : 'Each ayah on its own, with translation and buttons.'}</T>

      <SheetLabel>Arabic size</SheetLabel>
      <Stepper label="Arabic" value={r.arabicSize} min={ARABIC_SIZES.min} max={ARABIC_SIZES.max} step={ARABIC_SIZES.step} onChange={(arabicSize) => r.set({ arabicSize })} small="ع" big="ع" />

      <SheetLabel>Line spacing</SheetLabel>
      <Segments<LineSpacing> value={r.spacing} onChange={(spacing) => r.set({ spacing })} options={(Object.keys(LINE_SPACING) as LineSpacing[]).map((k) => [k, LINE_SPACING[k].label])} />

      <SheetLabel>Text colour</SheetLabel>
      <Row gap={8}>
        {(Object.keys(TEXT_TONES) as TextTone[]).map((k) => (
          <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: r.tone === k }} onPress={() => r.set({ tone: k })} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: r.tone === k ? colors.gold : colors.glassStrokeStrong, backgroundColor: r.tone === k ? colors.goldSoft : 'transparent' }}>
            <T v="quran" style={{ fontSize: 22, lineHeight: 48, color: TEXT_TONES[k].color }}>بِسْمِ</T>
            <T v="labelXs" color={r.tone === k ? colors.gold : colors.textMuted}>{TEXT_TONES[k].label}</T>
          </Pressable>
        ))}
      </Row>
      <T v="bodySm" color={colors.textFaint}>Soft and Sepia are gentler on the eyes at night.</T>

      <SheetLabel>Translation</SheetLabel>
      <ToggleRow icon="translate" title="Show English translation" sub={r.mode === 'mushaf' ? 'Shown in Ayah by ayah layout' : 'Pickthall'} value={r.translation} onChange={(translation) => r.set({ translation })} />
      {r.translation && r.mode === 'ayah' ? (
        <Stepper label="Translation" value={r.translationSize} min={TRANSLATION_SIZES.min} max={TRANSLATION_SIZES.max} step={TRANSLATION_SIZES.step} onChange={(translationSize) => r.set({ translationSize })} small="A" big="A" />
      ) : null}

      <SheetLabel>While reading</SheetLabel>
      {r.mode === 'ayah' ? <ToggleRow icon="gesture-tap-button" title="Ayah buttons" sub="Number, bookmark and play above each ayah" value={r.tools} onChange={(tools) => r.set({ tools })} /> : null}
      <ToggleRow icon="cellphone-lock" title="Keep the screen on" sub="The screen won’t dim or lock while a surah is open" value={r.keepAwake} onChange={(keepAwake) => r.set({ keepAwake })} />
      <ToggleRow icon="arrow-down-circle-outline" title="Follow the recitation" sub="Scroll to each ayah as it plays" value={r.follow} onChange={(follow) => r.set({ follow })} />

      <Pressable accessibilityRole="button" onPress={r.reset} style={{ marginTop: 10, alignItems: 'center', paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
        <T v="labelMd" color={colors.textMuted}>Reset to default</T>
      </Pressable>
    </Sheet>
  );
}
