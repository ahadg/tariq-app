// Levels of Jannah (free, in Learn). Reading only: the hundred levels, Al-Firdaus,
// and the deeds the Quran and sahih hadith say raise a person's rank. Nothing is
// tracked and no one's rank is shown: only Allah knows that.
// Sources are listed in src/data/darajat.ts (please have a scholar review).
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { AppHeader, Icon, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { FIRDAUS_DUA, LEVELS_HADITH, RISING_DEEDS } from '@/data/darajat';
import { colors, fonts, radius, space } from '@/theme/tokens';

// The deed lists in darajat.ts are worded as things you did today; here they are lessons.
const TITLES: Record<string, string> = {
  sujood: 'Many prostrations',
  wudu: 'Wudu done well when it’s hard',
  masjid: 'Walking to the masjid',
  waiting: 'Waiting for the next prayer',
  quran: 'Reciting the Quran',
  word: 'A good word that pleases Allah',
  character: 'Good character',
  knowledge: 'Faith and knowledge',
  orphan: 'Caring for an orphan',
};
const lesson = (why: string) => why.replace(/\s*Counted automatically[^.]*\./, '');

export default function LevelsOfJannah() {
  return (
    <Screen>
      <AppHeader back subtitle="Levels of Jannah" />

      <LinearGradient colors={['rgba(245,200,105,0.18)', 'rgba(167,139,250,0.10)', 'transparent']} style={{ borderRadius: radius.xl, borderWidth: 1, borderColor: colors.goldStroke, padding: space.lg, gap: space.md, alignItems: 'center' }}>
        <T v="labelXs" color={colors.textFaint}>Above it, the Throne of the Most Merciful</T>
        <LinearGradient colors={['#FFF3C4', colors.goldBright, '#C9952F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 20, paddingVertical: 8, borderRadius: radius.full, alignItems: 'center' }}>
          <T v="arabic" color={colors.onGold} style={{ fontSize: 20, lineHeight: 30 }}>الفردوس الأعلى</T>
          <T v="labelXs" color={colors.onGold}>Al-Firdaus · the highest</T>
        </LinearGradient>
        <T v="headlineLg" color={colors.gold} style={{ textAlign: 'center' }}>A hundred levels</T>
        <Quote text={LEVELS_HADITH.text} source={LEVELS_HADITH.source} />
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Only Allah knows anyone’s rank. These are the deeds He told us raise it, so we strive and ask.</T>
      </LinearGradient>

      <SectionHeader title="What raises your level" subtitle="From the Quran and sahih hadith" />
      {RISING_DEEDS.map((x) => (
        <View key={x.id} style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: `${x.color}22`, borderWidth: 1, borderColor: `${x.color}66` }}>
            <Icon name={x.icon} size={20} color={x.color} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{TITLES[x.id] ?? x.title}</T>
            <T v="bodySm" color={colors.textMuted}>{lesson(x.why)}</T>
            <T v="labelXs" color={colors.gold}>{x.source}</T>
          </View>
        </View>
      ))}

      <SectionHeader title="Ask for Al-Firdaus" />
      <View style={{ gap: 8, padding: space.lg, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft }}>
        <T v="arabic" color={colors.goldBright} style={{ fontSize: 24, lineHeight: 48, textAlign: 'center' }}>{FIRDAUS_DUA.ar}</T>
        <T v="bodySm" color={colors.gold} style={{ textAlign: 'center', fontFamily: fonts.semibold }}>{FIRDAUS_DUA.latin}</T>
        <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>{FIRDAUS_DUA.en}</T>
        <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>{FIRDAUS_DUA.note}</T>
      </View>
      <Row gap={8} style={{ justifyContent: 'center', paddingBottom: space.lg }}>
        <Icon name="information-outline" size={14} color={colors.textFaint} />
        <T v="bodySm" color={colors.textFaint} style={{ flex: 1 }}>Gathered from the Qur’an and hadith cited here. Please ask a scholar about anything you’re unsure of.</T>
      </Row>
    </Screen>
  );
}
