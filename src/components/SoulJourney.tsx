// "The Soul's Journey" block from the original Stitch Home: life clock,
// resting place and the 5 lanterns. Used on the Home screen.
import { useState } from 'react';
import { View } from 'react-native';
import { PRAYERS, USER } from '@/data/mock';
import { usePrayers } from '@/data/PrayerContext';
import { colors, space } from '@/theme/tokens';
import { PrayerRow } from './PrayerRow';
import { Card, Chip, Icon, Inset, Pill, Quote, Ring, Row, SectionHeader, T } from './ui';

const VIEWS = ['The Life Clock', 'The Resting Place'] as const;

export function SoulJourney() {
  const { states, fulfilled, markPrayed } = usePrayers();
  const [view, setView] = useState<(typeof VIEWS)[number]>('The Life Clock');

  return (
    <>
      <SectionHeader title="The Soul’s Journey" subtitle="A reminder of the road and where it leads" />
      <Row gap={6}>
        {VIEWS.map((v) => (
          <Chip key={v} label={v} active={view === v} onPress={() => setView(v)} />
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

      <SectionHeader title="The 5 Lanterns of the Grave" subtitle="Each prayer guards a gate in your resting place" />
      {PRAYERS.map((p) => (
        <PrayerRow key={p.id} prayer={p} state={states[p.id]} description={p.lantern} onLog={() => markPrayed(p.id)} />
      ))}
    </>
  );
}
