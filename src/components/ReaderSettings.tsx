// Quran reader settings sheet: layout, Arabic size, spacing, colour, translation.
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { ReciterRow } from './ReciterRow';
import { SPEAKERS } from '@/data/sakinahSettings';
import { langById, TRANSLATION_LANGS, useTranslationLang } from '@/lib/translations';
import { ARABIC_SIZES, arabicStyle, displayModeOf, displayPatch, LINE_SPACING, RATES, TEXT_TONES, TRANSLATION_SIZES, useReaderSettings, type DisplayMode, type LineSpacing, type ReaderMode, type TextTone } from '@/data/readerSettings';
import { colors, fonts, radius } from '@/theme/tokens';
import { SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { Icon, type IconName, Row, T } from './ui';

const LISTEN: ['arabic' | 'translation' | 'both', string, string, IconName][] = [
  ['arabic', 'Arabic', 'The recitation', 'account-voice'],
  ['translation', 'Meaning', 'Spoken in your language', 'translate'],
  ['both', 'Both', 'Each ayah, then its meaning', 'swap-horizontal'],
];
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

/**
 * Reading settings. `scope="reader"` (inside a surah) is quick display tweaks;
 * `scope="quran"` (Quran main screen) adds the voice, recitation and Khatam.
 * Both read and write the same saved settings.
 */
export function ReaderSettingsSheet({ visible, onClose, scope = 'reader' }: { visible: boolean; onClose: () => void; scope?: 'reader' | 'quran' }) {
  const r = useReaderSettings();
  const { lang, setLang } = useTranslationLang();
  const home = scope === 'quran';
  return (
    <Sheet visible={visible} onClose={onClose} icon={home ? 'cog-outline' : 'format-size'} eyebrow={home ? 'Quran settings' : 'Reading settings'} title={home ? 'Reading and listening' : 'Make it easy to read'}>
      {/* Live preview */}
      <View style={{ padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: 'rgba(16,27,49,0.85)', gap: 6 }}>
        <T v="quran" style={{ ...arabicStyle(r), textAlign: 'right', writingDirection: 'rtl' }}>{SAMPLE}</T>
        {r.translation && r.mode === 'ayah' ? <T v="bodyMd" color={colors.textMuted} style={{ fontSize: r.translationSize, lineHeight: Math.round(r.translationSize * 1.45) }}>Praise be to Allah, Lord of the Worlds,</T> : null}
        <T v="labelXs" color={colors.textFaint}>Preview · translation shown in {langById(lang).label}</T>
      </View>

      <SheetLabel>Show</SheetLabel>
      <Segments<DisplayMode> value={displayModeOf(r)} onChange={(m) => r.set(displayPatch(m))} options={[['arabic', 'Arabic'], ['meaning', 'With meaning'], ['words', 'Word by word']]} />
      {r.wordByWord ? <T v="bodySm" color={colors.textFaint}>Each Arabic word with its meaning under it, then the full meaning of the ayah. Uses the Ayah by ayah layout.</T> : null}

      <SheetLabel>Layout</SheetLabel>
      <Segments<ReaderMode> value={r.mode} onChange={(mode) => r.set(mode === 'mushaf' ? { mode, wordByWord: false } : { mode })} options={[['ayah', 'Ayah by ayah', 'format-list-text'], ['mushaf', 'Mushaf page', 'book-open-page-variant']]} />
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
      <ToggleRow icon="translate" title="Show translation" sub={r.mode === 'mushaf' ? 'Under each ayah in Ayah by ayah; in the ayah bar in Mushaf page' : `${langById(lang).label} · ${langById(lang).source}`} value={r.translation} onChange={(translation) => r.set({ translation })} />
      {r.translation ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {TRANSLATION_LANGS.map((x) => {
            const on = x.id === lang;
            return (
              <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={x.label} onPress={() => setLang(x.id)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : 'transparent' }}>
                <T v="labelMd" color={on ? colors.gold : colors.textMuted}>{x.id === 'en.saheeh' ? 'English (Saheeh)' : x.native}</T>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      {r.translation && r.mode === 'ayah' ? (
        <Stepper label="Translation" value={r.translationSize} min={TRANSLATION_SIZES.min} max={TRANSLATION_SIZES.max} step={TRANSLATION_SIZES.step} onChange={(translationSize) => r.set({ translationSize })} small="A" big="A" />
      ) : null}

      <SheetLabel>Listening</SheetLabel>
      <ListenPicker reciter={home} />
      <Segments<string> value={String(r.rate)} onChange={(v) => r.set({ rate: Number(v) })} options={RATES.map((x) => [String(x.rate), x.label])} />
      <T v="bodySm" color={colors.textFaint}>Recitation speed · {RATES.find((x) => x.rate === r.rate)?.note ?? 'Custom'}</T>
      {home ? <ToggleRow icon="arrow-down-circle-outline" title="Follow the recitation" sub="Scroll to each ayah as it plays" value={r.follow} onChange={(follow) => r.set({ follow })} /> : null}

      <SheetLabel>While reading</SheetLabel>
      {r.mode === 'ayah' ? <ToggleRow icon="gesture-tap-button" title="Ayah buttons" sub="Number, bookmark and play above each ayah" value={r.tools} onChange={(tools) => r.set({ tools })} /> : null}
      <ToggleRow icon="cellphone-lock" title="Keep the screen on" sub="The screen won’t dim or lock while a surah is open" value={r.keepAwake} onChange={(keepAwake) => r.set({ keepAwake })} />
      {home ? null : <ToggleRow icon="arrow-down-circle-outline" title="Follow the recitation" sub="Scroll to each ayah as it plays" value={r.follow} onChange={(follow) => r.set({ follow })} />}

      {home ? (
        <>
          <SheetLabel>Khatam</SheetLabel>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onClose();
              router.push('/quran/khatam');
            }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.emeraldStroke, backgroundColor: colors.emeraldSoft, opacity: pressed ? 0.75 : 1 })}
          >
            <Icon name="flag-checkered" size={20} color={colors.emeraldBright} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd">Khatam plan and reminders</T>
              <T v="bodySm" color={colors.textMuted}>Daily portion, rest days, reading reminders</T>
            </View>
            <Icon name="chevron-right" size={18} color={colors.emeraldBright} />
          </Pressable>
          <SheetLabel>Daily habit</SheetLabel>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onClose();
              router.push('/quran/setup');
            }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft, opacity: pressed ? 0.75 : 1 })}
          >
            <Icon name="clock-star-four-points-outline" size={20} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd">Daily goal, reading time and reminders</T>
              <T v="bodySm" color={colors.textMuted}>Walk through the Quran setup again</T>
            </View>
            <Icon name="chevron-right" size={18} color={colors.gold} />
          </Pressable>
        </>
      ) : null}

      <Pressable accessibilityRole="button" onPress={r.reset} style={{ marginTop: 10, alignItems: 'center', paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
        <T v="labelMd" color={colors.textMuted}>Reset to default</T>
      </Pressable>
    </Sheet>
  );
}

/** Arabic, its spoken meaning, or both, one ayah at a time. Shared by the Quran reader and Azkar. */
export function ListenPicker({ reciter = true }: { reciter?: boolean }) {
  const r = useReaderSettings();
  return (
    <>
      <Row gap={8}>
        {LISTEN.map(([id, label, sub, icon]) => {
          const on = r.listen === id;
          return (
            <Pressable key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => r.set({ listen: id })} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 6, borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : colors.glass1 }}>
              <Icon name={icon} size={22} color={on ? colors.gold : colors.textMuted} />
              <T v="labelMd" color={on ? colors.gold : colors.text}>{label}</T>
              <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center', fontSize: 11, lineHeight: 14 }}>{sub}</T>
            </Pressable>
          );
        })}
      </Row>
      {reciter || r.listen === 'arabic' ? <ReciterRow /> : null}
      {r.listen !== 'arabic' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {SPEAKERS.map((x) => {
              const on = x.id === r.speaker;
              return (
                <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${x.name} spoken translation`} onPress={() => r.set({ speaker: x.id })} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : 'transparent' }}>
                  <T v="labelMd" color={on ? colors.gold : colors.text}>{x.name}</T>
                  <T v="bodySm" color={colors.textFaint} style={{ fontSize: 11, lineHeight: 14 }}>{x.note}</T>
                </Pressable>
              );
            })}
          </ScrollView>
          <T v="bodySm" color={colors.textFaint}>A narrator reads the meaning. Spoken voices exist in these languages only.</T>
        </>
      ) : null}
    </>
  );
}
