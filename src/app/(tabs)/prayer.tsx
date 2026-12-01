// Prayer · "Sacred Horizons & Prayer" (free).
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { PrayerRow } from '@/components/PrayerRow';
import { AppHeader, Card, GoldButton, IconButton, Icon, Inset, Pill, ProgressBar, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PRAYERS, USER } from '@/data/mock';
import { formatHijri, toHijri } from '@/lib/hijri';
import { usePrayers } from '@/data/PrayerContext';
import { colors, space } from '@/theme/tokens';

export default function PrayerScreen() {
  const { states, fulfilled, active, markPrayed } = usePrayers();
  const [tahajjud, setTahajjud] = useState(true);

  return (
    <Screen>
      <AppHeader subtitle="Tariq Liturgy" />

      <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Pill label={formatHijri(toHijri(new Date()))} tone="gold" />
        <Row gap={4}>
          <Icon name="map-marker-outline" size={14} color={colors.emeraldBright} />
          <T v="labelMd" color={colors.emeraldBright}>{USER.city}</T>
        </Row>
      </Row>
      <T v="headlineLg">Sacred Horizons & Prayer</T>

      {active ? (
        <Card variant="gold" style={{ gap: space.md }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Pill label={`Active now • ${active.arabic}`} tone="gold" />
              <T v="displayHero">{active.name}</T>
              <T v="quote" color={colors.textMuted}>{active.tag}</T>
            </View>
            <Inset style={{ alignItems: 'center', padding: 10 }}>
              <Icon name="navigation-variant-outline" size={20} color={colors.gold} />
              <T v="labelMd">122° SE</T>
              <T v="labelXs" color={colors.textMuted}>Makkah</T>
            </Inset>
          </Row>
          <Inset>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd" color={colors.textMuted}>Interval window</T>
              <T v="labelMd" color={colors.gold}>18m left before closure</T>
            </Row>
            <ProgressBar value={0.8} />
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="bodySm" color={colors.textMuted}>Started {active.time}</T>
              <T v="bodySm" color={colors.textMuted}>Next enters soon</T>
            </Row>
          </Inset>
          <Row gap={10}>
            <GoldButton label={`Record ${active.name} Prayed`} icon="check-circle-outline" onPress={() => markPrayed(active.id)} style={{ flex: 1 }} />
            <IconButton icon="volume-high" />
          </Row>
          <Quote text="Maintain with care the [obligatory] prayers and [in particular] the middle prayer." source={`Al-Baqarah 2:238 · +${active.noor} Noor`} />
        </Card>
      ) : (
        <Card variant="emerald" style={{ alignItems: 'center' }}>
          <Icon name="check-decagram" size={28} color={colors.emeraldBright} />
          <T v="headlineSm">All five prayers fulfilled today</T>
        </Card>
      )}

      <SectionHeader title="Daily Prayer Horizon" right={<T v="labelMd" color={colors.emeraldBright}>{fulfilled} of 5 fulfilled</T>} />
      {PRAYERS.map((p) => (
        <PrayerRow key={p.id} prayer={p} state={states[p.id]} description={`${p.tag} · +${p.noor} Noor`} onLog={() => markPrayed(p.id)} />
      ))}

      <Card variant="raised" style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T v="labelXs" color={colors.emeraldBright}>Sanctuary alignment</T>
            <T v="headlineMd">Qibla Direction</T>
            <T v="bodySm" color={colors.textMuted}>Makkah al-Mukarramah vector angle</T>
          </View>
          <Pill label="122.4° SE" tone="gold" />
        </Row>
        <Inset style={{ alignItems: 'center', paddingVertical: space.xl }}>
          <View style={{ width: 120, height: 120, borderRadius: 60, borderWidth: 1, borderColor: colors.goldStroke, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ transform: [{ rotate: '122deg' }] }}>
              <Icon name="navigation" size={40} color={colors.gold} />
            </View>
          </View>
          <T v="bodyMd">Face Southeast (122°)</T>
          <T v="bodySm" color={colors.emeraldBright}>True north calibrated</T>
        </Inset>
        {/* TODO: drive with expo-location + device heading */}
      </Card>

      <Card variant="raised">
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={10}>
            <Icon name="weather-night" size={24} color={colors.gold} />
            <View>
              <T v="labelXs" color={colors.gold}>Night vigil · قيام الليل</T>
              <T v="headlineMd">Tahajjud Station</T>
            </View>
          </Row>
          <Switch value={tahajjud} onValueChange={setTahajjud} trackColor={{ true: colors.emerald, false: '#333' }} />
        </Row>
        <T v="bodyMd" color={colors.textMuted}>
          Optimal last-third of night commences at <T v="bodyMd" color={colors.gold}>02:15 AM</T>. Soft crescendo chime set for peaceful awakening.
        </T>
        <Row gap={10}>
          <Inset style={{ flex: 1 }}>
            <T v="labelXs" color={colors.textMuted}>Wake horizon</T>
            <T v="headlineSm">03:00 AM</T>
          </Inset>
          <Inset style={{ flex: 1 }}>
            <T v="labelXs" color={colors.textMuted}>Intended rak’ahs</T>
            <T v="headlineSm" color={colors.emeraldBright}>8 + 3 Witr</T>
          </Inset>
        </Row>
        <Quote text="Our Lord descends to the lowest heaven when one-third of the night remains..." source="Sahih al-Bukhari" />
      </Card>
    </Screen>
  );
}
