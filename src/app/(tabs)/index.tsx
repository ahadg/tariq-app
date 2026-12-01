// Home · "The Soul's Journey: Grave of Light" (free).
// Also folds in the overdue banner + mood row from the "Mortal Path" variants.
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { PrayerRow } from '@/components/PrayerRow';
import {
  AppHeader,
  Card,
  Chip,
  GhostButton,
  GoldButton,
  Icon,
  type IconName,
  Inset,
  Pill,
  ProgressBar,
  Quote,
  Ring,
  Row,
  Screen,
  SectionHeader,
  T,
} from '@/components/ui';
import { GATES, PRAYERS, USER } from '@/data/mock';
import { usePrayers } from '@/data/PrayerContext';
import type { FeatureId } from '@/premium/features';
import { PremiumBadge } from '@/premium/PremiumGate';
import { colors, space } from '@/theme/tokens';

const VIEWS = ['The Life Clock', 'The Resting Place', 'Jannah Gates'] as const;
const MOODS = ['Anxious', 'Neutral', 'Radiant Peace'] as const;

const PATHS: { feature: FeatureId; href: Href; icon: IconName; title: string; body: string }[] = [
  { feature: 'deeds', href: '/deeds', icon: 'key-variant', title: 'Deeds of Light', body: 'Sunnah deeds & keys to Jannah' },
  { feature: 'garden', href: '/garden', icon: 'flower-tulip-outline', title: 'Garden of Istighfar', body: 'Plant light with every istighfar' },
  { feature: 'suhbah', href: '/suhbah', icon: 'account-group-outline', title: 'Suhbah', body: 'Companions on the road' },
];

export default function Home() {
  const { states, fulfilled, active, markPrayed } = usePrayers();
  const [view, setView] = useState<(typeof VIEWS)[number]>('The Life Clock');
  const [mood, setMood] = useState<(typeof MOODS)[number]>('Neutral');

  return (
    <Screen>
      <AppHeader subtitle="The Road to Jannah" />

      {active ? (
        <Card variant="gold" style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Pill label={`${active.name} window open`} tone="gold" icon="timer-sand" />
            <T v="labelMd" color={colors.textMuted}>{USER.hijri}</T>
          </Row>
          <T v="bodyMd" color={colors.textMuted}>
            {active.name} closes soon. Light your lantern before the window ends.
          </T>
          <T v="labelXs" color={colors.textMuted}>Spiritual horizon</T>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {MOODS.map((m) => (
              <Chip key={m} label={m} active={mood === m} onPress={() => setMood(m)} />
            ))}
          </Row>
        </Card>
      ) : null}

      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        {VIEWS.map((v) => (
          <Chip key={v} label={v} active={view === v} onPress={() => (v === 'Jannah Gates' ? router.navigate('/jannah') : setView(v))} />
        ))}
      </Row>

      {view === 'The Life Clock' ? (
        <Card variant="raised" style={{ gap: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={6}>
              <Icon name="timer-sand" size={16} color={colors.gold} />
              <T v="labelXs" color={colors.textMuted}>Mortal Arc</T>
            </Row>
            <Pill label={`Age ${USER.age} / Halfway`} tone="gold" />
          </Row>
          <View style={{ alignItems: 'center' }}>
            <Ring value={USER.lifespanPct} size={190}>
              <T v="labelXs" color={colors.textMuted}>Time elapsed</T>
              <T v="displayHero" style={{ fontSize: 34 }}>{USER.daysWalked.toLocaleString()}</T>
              <T v="bodySm" color={colors.emeraldBright}>Days walked on earth</T>
              <T v="bodySm" color={colors.textMuted}>Approx. {Math.round(USER.lifespanPct * 1000) / 10}% elapsed</T>
            </Ring>
          </View>
          <Inset>
            <T v="arabic" style={{ fontSize: 20, lineHeight: 32, textAlign: 'center' }} color={colors.gold}>
              كُن فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ
            </T>
            <Quote text="Be in this world as if you were a stranger or a traveler passing through a path." source="Sahih al-Bukhari 6416" />
          </Inset>
          <Inset style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <T v="bodyMd">5 Daily Torches in the Grave</T>
              <T v="bodySm" color={colors.textMuted}>Today’s guardianship</T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T v="headlineMd" color={colors.gold}>{fulfilled} / 5</T>
              <T v="labelXs" color={colors.textMuted}>Lit with Noor</T>
            </View>
          </Inset>
        </Card>
      ) : (
        <Card variant="emerald" style={{ gap: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineSm">الرَّوْضَة أَم الظُّلْمَة</T>
            <Pill label="Garden of Noor" tone="emerald" />
          </Row>
          <T v="bodySm" color={colors.textMuted}>
            Your resting place is illuminated by each prayer, or left cold and barren through neglect.
          </T>
          <Row gap={10} style={{ justifyContent: 'center', paddingVertical: space.md }}>
            {PRAYERS.map((p) => {
              const lit = states[p.id] === 'done';
              return (
                <View key={p.id} style={{ alignItems: 'center', gap: 4 }}>
                  <View
                    style={{
                      width: 40,
                      height: 58,
                      borderTopLeftRadius: 20,
                      borderTopRightRadius: 20,
                      borderRadius: 6,
                      borderWidth: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderColor: lit ? colors.emeraldStroke : colors.glassStroke,
                      backgroundColor: lit ? colors.emeraldSoft : 'rgba(255,255,255,0.03)',
                    }}
                  >
                    <Icon name={lit ? 'lightbulb-on' : 'lightbulb-outline'} size={18} color={lit ? colors.goldBright : colors.textFaint} />
                  </View>
                  <T v="labelXs" color={lit ? colors.text : colors.textFaint}>{p.name}</T>
                </View>
              );
            })}
          </Row>
          <T v="bodySm" color={colors.emeraldBright} style={{ textAlign: 'center' }}>
            Fragrant breezes of Jannah expand {fulfilled * 14} cubits
          </T>
        </Card>
      )}

      <SectionHeader title="The 5 Lanterns of the Grave" subtitle="Each prayer guards a gate in your resting place" right={<Pill label="Active bastion" tone="gold" icon="shield-outline" />} />
      {PRAYERS.map((p) => (
        <PrayerRow key={p.id} prayer={p} state={states[p.id]} description={p.lantern} onLog={() => markPrayed(p.id)} />
      ))}

      <Card variant="raised">
        <Row gap={8}>
          <Icon name="heart-outline" size={18} color={colors.gold} />
          <T v="headlineSm">Aspiration & Sakinah</T>
        </Row>
        <T v="arabic" style={{ fontSize: 22, lineHeight: 36, textAlign: 'center' }} color={colors.gold}>
          يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً
        </T>
        <Quote text="O tranquil soul! Return to your Lord, well-pleased and well-pleasing." source="Surah Al-Fajr 89:27–28" />
      </Card>

      <SectionHeader
        title="Gates of Jannah Horizons"
        right={<GhostButton label="8 Gates" icon="chevron-right" onPress={() => router.navigate('/jannah')} />}
      />
      <Row gap={12}>
        {GATES.slice(0, 2).map((g, i) => (
          <Card key={g.id} style={{ flex: 1 }} onPress={() => router.navigate('/jannah')}>
            <T v="labelXs" color={colors.gold}>Gate {i + 1}</T>
            <T v="bodyMd" style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}>{g.name}</T>
            <T v="bodySm" color={colors.textMuted}>{g.meaning}</T>
            <ProgressBar value={g.progress} tone="emerald" />
            <T v="labelMd" color={colors.emeraldBright}>{Math.round(g.progress * 100)}% consistency</T>
          </Card>
        ))}
      </Row>

      <SectionHeader title="Paths of Light" subtitle="Go deeper on the road" />
      {PATHS.map((p) => (
        <Card key={p.feature} onPress={() => router.push(p.href)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name={p.icon} size={24} color={colors.gold} />
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}>{p.title}</T>
            <T v="bodySm" color={colors.textMuted}>{p.body}</T>
          </View>
          <PremiumBadge feature={p.feature} />
          <Icon name="chevron-right" size={20} color={colors.textFaint} />
        </Card>
      ))}

      <GoldButton
        label={active ? `Ignite Today’s Noor (Record ${active.name})` : 'All lanterns lit today'}
        icon="star-four-points"
        onPress={() => active && markPrayed(active.id)}
      />
    </Screen>
  );
}
