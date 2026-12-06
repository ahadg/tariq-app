// Learn (free): one place for the reading-only parts of Tariq. Journey of the
// Soul, Dunya & Akhirah, the Gates and Levels of Jannah, and the teachings on
// tawbah and istighfar that used to sit in the Garden of Istighfar.
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { LayoutAnimation, Pressable, View } from 'react-native';
import { AppHeader, GoldButton, Icon, type IconName, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { colors, fonts, radius, space } from '@/theme/tokens';

const TOPICS: { title: string; sub: string; icon: IconName; colors: [string, string]; href: Href; tag?: string }[] = [
  { title: 'Journey of the Soul', sub: 'Death, the grave, Barzakh and the Day of Resurrection, stage by stage', icon: 'timeline-text-outline', colors: ['#5EEAD4', '#0F766E'], href: '/journey' },
  { title: 'Dunya & Akhirah', sub: 'How short this life is, and what lasts', icon: 'timer-sand', colors: ['#FDE68A', '#B45309'], href: '/akhirah' },
  { title: 'Gates & Levels of Jannah', sub: 'The eight gates, the hundred levels, and the deeds tied to them', icon: 'gate', colors: ['#FDE68A', '#A78BFA'], href: '/jannah', tag: 'Tariq+' },
];

const SAYYID = {
  ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
  en: 'O Allah, You are my Lord; there is no god but You. You created me and I am Your servant, and I keep Your covenant and promise as best I can. I seek refuge in You from the evil I have done. I acknowledge Your blessings upon me and I acknowledge my sin, so forgive me, for none forgives sins but You.',
};

/** The tawbah & istighfar lesson, in short sections you can open one at a time. */
const LESSON: { id: string; title: string; icon: IconName; body: () => React.ReactNode }[] = [
  {
    id: 'hope',
    title: 'Never despair of Allah’s mercy',
    icon: 'heart-outline',
    body: () => (
      <>
        <Quote text="Say: O My servants who have wronged themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins. He is the Forgiving, the Merciful." source="Quran 39:53" />
        <Quote text="Allah stretches out His hand at night so that the one who sinned by day may repent, and stretches out His hand by day so that the one who sinned by night may repent, until the sun rises from the west." source="Muslim 2759" />
      </>
    ),
  },
  {
    id: 'how',
    title: 'What sincere tawbah is',
    icon: 'format-list-checks',
    body: () => (
      <>
        <T v="bodySm" color={colors.textMuted}>Scholars explain that sincere repentance means you:</T>
        {['Leave the sin now', 'Regret having done it', 'Resolve not to return to it', 'Return any right taken from a person, or seek their pardon'].map((x, i) => (
          <Row key={x} gap={10}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
              <T v="labelMd" color={colors.gold}>{i + 1}</T>
            </View>
            <T v="bodyMd" style={{ flex: 1 }}>{x}</T>
          </Row>
        ))}
        <T v="bodySm" color={colors.textFaint}>As explained by an-Nawawi in Riyad as-Salihin, chapter on repentance.</T>
        <Quote text="Those who, when they commit an immorality or wrong themselves, remember Allah and seek forgiveness for their sins… and do not persist in what they have done while they know." source="Quran 3:135" />
      </>
    ),
  },
  {
    id: 'prophet',
    title: 'The Prophet’s own istighfar',
    icon: 'account-voice',
    body: () => <Quote text="O people, turn to Allah in repentance, for I turn to Him a hundred times a day." source="Muslim 2702" />,
  },
  {
    id: 'sayyid',
    title: 'Sayyid al-Istighfar',
    icon: 'crown-outline',
    body: () => (
      <>
        <T v="arabic" color={colors.goldBright} style={{ fontSize: 20, lineHeight: 40, textAlign: 'right', paddingTop: 6 }}>{SAYYID.ar}</T>
        <T v="bodySm" color={colors.textMuted}>{SAYYID.en}</T>
        <T v="bodySm" color={colors.text}>Whoever says it in the day with certainty and dies before evening, or at night and dies before morning, is among the people of Jannah.</T>
        <T v="labelMd" color={colors.gold}>Bukhari 6306</T>
      </>
    ),
  },
  {
    id: 'fruits',
    title: 'What istighfar brings',
    icon: 'sprout-outline',
    body: () => (
      <Quote text="Ask forgiveness of your Lord, indeed He is ever Forgiving. He will send rain from the sky upon you in abundance, give you wealth and children, and provide for you gardens and rivers." source="Quran 71:10–12" />
    ),
  },
];

export default function LearnScreen() {
  const [open, setOpen] = useState<string | null>('hope');
  const toggle = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => (o === id ? null : id));
  };

  return (
    <Screen>
      <AppHeader back subtitle="Learn" right={<View />} />
      <T v="bodySm" color={colors.textMuted}>Reading and reflection from the Quran and Sunnah. Take one thing with you today.</T>

      <View style={{ gap: 10 }}>
        {TOPICS.map((t) => (
          <Pressable key={t.title} accessibilityRole="button" accessibilityLabel={t.title} onPress={() => router.push(t.href)} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
            <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: `${t.colors[0]}55` }}>
              <LinearGradient colors={[`${t.colors[1]}55`, 'rgba(13,21,39,0.9)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
                <LinearGradient colors={t.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={t.icon} size={24} color={colors.onGold} />
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <Row gap={6}>
                    <T v="bodyLg" style={{ fontFamily: fonts.semibold }}>{t.title}</T>
                    {t.tag ? <T v="labelXs" color={colors.gold} style={{ fontSize: 9 }}>{t.tag}</T> : null}
                  </Row>
                  <T v="bodySm" color={colors.textMuted}>{t.sub}</T>
                </View>
                <Icon name="chevron-right" size={20} color={colors.textFaint} />
              </LinearGradient>
            </View>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Tawbah & istighfar" subtitle="Turning back to Allah" />
      <View style={{ gap: 8 }}>
        {LESSON.map((l) => {
          const on = open === l.id;
          return (
            <View key={l.id} style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.goldStroke : colors.glassStroke, backgroundColor: on ? 'rgba(16,27,49,0.85)' : colors.glass1, overflow: 'hidden' }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => toggle(l.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
                <Icon name={l.icon} size={20} color={colors.gold} />
                <T v="bodyMd" style={{ flex: 1, fontFamily: fonts.semibold }}>{l.title}</T>
                <Icon name={on ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textFaint} />
              </Pressable>
              {on ? <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: space.sm }}>{l.body()}</View> : null}
            </View>
          );
        })}
      </View>

      <GoldButton label="Start a Tawbah goal" icon="flag-checkered" onPress={() => router.push('/goals')} />
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Sources compiled for guidance. Please confirm details with a qualified scholar.</T>
    </Screen>
  );
}
