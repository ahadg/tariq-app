// Sakinah settings sheet: what you hear (reciter, spoken translation, or both),
// the on-screen translation, and playback.
import { Pressable, ScrollView, View } from 'react-native';
import { reciterById } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { ARABIC_RECITERS, SPEAKERS, useSakinahSettings, type VoiceMode } from '@/data/sakinahSettings';
import { langById, TRANSLATION_LANGS, useTranslationLang } from '@/lib/translations';
import { colors, fonts, radius } from '@/theme/tokens';
import { SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { Icon, type IconName, Row, T } from './ui';

const MODES: [VoiceMode, string, string, IconName][] = [
  ['arabic', 'Arabic', 'The recitation only', 'account-voice'],
  ['translation', 'Translation', 'Spoken in your language', 'translate'],
  ['both', 'Both', 'Each ayah, then its meaning', 'swap-horizontal'],
];
const TIMERS = [0, 15, 30, 60];

function Chips<T extends string>({ items, value, onPick }: { items: { id: T; label: string; sub?: string }[]; value: T; onPick: (id: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {items.map((x) => {
        const on = x.id === value;
        return (
          <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={x.label} onPress={() => onPick(x.id)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : 'transparent' }}>
            <T v="labelMd" color={on ? colors.gold : colors.text}>{x.label}</T>
            {x.sub ? <T v="bodySm" color={colors.textFaint} style={{ fontSize: 11, lineHeight: 14 }}>{x.sub}</T> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SakinahSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useSakinahSettings();
  const d = useDevotion();
  const { lang, setLang } = useTranslationLang();
  const quranReciter = reciterById(d.reciter);
  return (
    <Sheet visible={visible} onClose={onClose} icon="cog-outline" eyebrow="Sakinah settings" title="Voice and playback">
      <SheetLabel>What you hear</SheetLabel>
      <Row gap={8}>
        {MODES.map(([id, label, sub, icon]) => {
          const on = s.mode === id;
          return (
            <Pressable key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => s.set({ mode: id })} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 6, borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : colors.glass1 }}>
              <Icon name={icon} size={22} color={on ? colors.gold : colors.textMuted} />
              <T v="labelMd" color={on ? colors.gold : colors.text}>{label}</T>
              <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center', fontSize: 11, lineHeight: 14 }}>{sub}</T>
            </Pressable>
          );
        })}
      </Row>

      {s.mode !== 'translation' ? (
        <>
          <SheetLabel>Reciter</SheetLabel>
          <Chips
            value={s.reciter ?? 'quran'}
            onPick={(id) => s.set({ reciter: id === 'quran' ? null : id })}
            items={[
              { id: 'quran', label: 'Same as Quran', sub: quranReciter.translation ? 'Alafasy' : quranReciter.name },
              ...ARABIC_RECITERS.map((r) => ({ id: r.id, label: r.name, sub: r.note })),
            ]}
          />
        </>
      ) : null}

      {s.mode !== 'arabic' ? (
        <>
          <SheetLabel>Spoken translation</SheetLabel>
          <Chips value={s.speaker} onPick={(speaker) => s.set({ speaker })} items={SPEAKERS.map((r) => ({ id: r.id, label: r.name, sub: r.note }))} />
          <T v="bodySm" color={colors.textFaint}>A narrator reads the meaning of each ayah. Spoken voices exist in these languages only.</T>
        </>
      ) : null}

      <SheetLabel>Translation on screen</SheetLabel>
      <Chips value={lang} onPick={setLang} items={TRANSLATION_LANGS.map((x) => ({ id: x.id, label: x.id === 'en.saheeh' ? 'English (Saheeh)' : x.native, sub: x.id === 'en' ? 'Pickthall' : x.label }))} />
      <T v="bodySm" color={colors.textFaint}>{langById(lang).source}. Shown in the full player; the same choice is used in the Quran reader.</T>

      <SheetLabel>Playback</SheetLabel>
      <View style={{ gap: 8, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
        <Row gap={10}>
          <Icon name="timer-outline" size={20} color={colors.gold} />
          <View style={{ flex: 1 }}>
            <T v="bodyMd">Start with a sleep timer</T>
            <T v="bodySm" color={colors.textMuted}>Stops on its own; the track repeats until then</T>
          </View>
        </Row>
        <Row gap={6}>
          {TIMERS.map((m) => (
            <Pressable key={m} accessibilityRole="radio" accessibilityState={{ selected: s.timer === m }} onPress={() => s.set({ timer: m })} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: s.timer === m ? colors.gold : colors.glassStrokeStrong, backgroundColor: s.timer === m ? colors.goldSoft : 'transparent' }}>
              <T v="labelMd" color={s.timer === m ? colors.gold : colors.textMuted} style={{ fontFamily: fonts.semibold }}>{m ? `${m} min` : 'Off'}</T>
            </Pressable>
          ))}
        </Row>
      </View>
      <ToggleRow icon="repeat" title="Repeat the track" sub="Play it again from the start when it ends" value={s.repeat} onChange={(repeat) => s.set({ repeat })} />
      <ToggleRow icon="arrow-expand" title="Open the full player" sub="Show the ayah and translation when a track starts" value={s.autoOpen} onChange={(autoOpen) => s.set({ autoOpen })} />
    </Sheet>
  );
}
