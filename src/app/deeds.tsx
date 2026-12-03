// Tariq+ · "Deeds of Light & Gates" (Jannah keys).
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AppHeader, Card, Chip, GoldButton, Icon, type IconName, Inset, Pill, ProgressBar, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PremiumGate } from '@/premium/PremiumGate';
import { colors, radius, space } from '@/theme/tokens';

type Deed = { id: string; icon: IconName; title: string; hadith: string; source: string; gate: string; noor: number };

const SIN_ERASERS: Deed[] = [
  { id: 'subhan', icon: 'fingerprint', title: '100× SubhanAllah wa bihamdihi', hadith: 'Whoever says it 100 times in a day, his sins will be wiped away even if they are like the foam of the ocean.', source: 'Bukhari', gate: 'Bab Adh-Dhikr', noor: 100 },
  { id: 'wudu', icon: 'water-outline', title: 'Mindful Wudu & walking to prayer', hadith: 'Sins wash away with the last drop of water; for every step taken to the mosque, one sin is expiated.', source: 'Muslim', gate: 'Bab As-Salat', noor: 140 },
  { id: 'pardon', icon: 'heart-outline', title: 'Pardoning an offense', hadith: 'Whoever restrains his anger when he has the power to unleash it, Allah will call him in front of all creation.', source: 'Abu Dawud', gate: 'Bab Al-Kazimeen', noor: 200 },
  { id: 'sadaqah', icon: 'hand-heart-outline', title: 'Secret micro-sadaqah', hadith: 'Charity given in secret extinguishes the anger of the Lord and wipes away sins as water puts out fire.', source: 'Tirmidhi', gate: 'Bab As-Sadaqah', noor: 180 },
];

const QUESTS = [
  { id: 'rawatib', gate: 'Bab As-Salat', title: '12 Sunnah Rawatib Rak’ahs', body: 'Whoever prays 12 rak’ahs voluntarily in a day, Allah builds for him a house in Paradise.', noor: 240, mins: '15 min' },
  { id: 'fast', gate: 'Bab Ar-Rayyan', title: 'Intention for Sunnah fast (Thu)', body: 'There is a gate in Paradise called Ar-Rayyan through which only those who observed fasts will enter.', noor: 160, mins: '' },
  { id: 'sayyid', gate: 'Bab Al-Iman', title: 'Sayyid al-Istighfar at sunset', body: 'If someone recites this with firm faith in the evening and dies that night, he will enter Jannah.', noor: 150, mins: '1 min' },
];

const FILTERS = ['All 8 Gates', 'Bab As-Salat', 'Bab Ar-Rayyan', 'Bab Al-Iman'];

function Check({ done, onPress }: { done: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={{ width: 28, height: 28, borderRadius: radius.sm, borderWidth: 1.5, borderColor: done ? colors.emerald : colors.glassStrokeStrong, backgroundColor: done ? colors.emeraldSoft : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {done ? <Icon name="check" size={18} color={colors.emeraldBright} /> : null}
    </Pressable>
  );
}

export default function Deeds() {
  const [done, setDone] = useState<Record<string, boolean>>({ sadaqah: true, fast: true });
  const [filter, setFilter] = useState(FILTERS[0]);
  const toggle = (id: string) => setDone((d) => ({ ...d, [id]: !d[id] }));
  const erased = SIN_ERASERS.filter((d) => done[d.id]).length;
  const quests = QUESTS.filter((q) => filter === FILTERS[0] || q.gate === filter);

  return (
    <PremiumGate feature="deeds" subtitle="Deeds of Light">
      <Screen>
        <AppHeader back subtitle="Deeds of Light" right={<Pill label="+840 Noor" tone="gold" />} />
        <T v="headlineLg">Deeds of Light & Gates</T>
        <T v="bodySm" color={colors.textMuted}>Daily sunnah deeds, verified sin erasers, and fortification of the 8 eternal portals.</T>

        <Card variant="gold" style={{ gap: space.md }}>
          <Pill label="Most beloved deed today" tone="gold" icon="star-four-points" />
          <Quote text="The most beloved deeds to Allah are those that are consistent, even if they are small." source="Sahih al-Bukhari" />
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineMd" style={{ flex: 1 }}>Ayat al-Kursi after Fardh Salah</T>
            <Pill label="Bab Al-Iman" tone="emerald" />
          </Row>
          <T v="bodySm" color={colors.textMuted}>
            Whoever recites Ayat al-Kursi after every obligatory prayer, nothing stands between him and entering Paradise except death. (An-Nasa’i)
          </T>
          <GoldButton
            label={done.kursi ? 'Fulfilled · +120 Noor' : 'Mark fulfilled (+120 Noor)'}
            icon={done.kursi ? 'check-decagram' : 'check-circle-outline'}
            onPress={() => toggle('kursi')}
          />
        </Card>

        <SectionHeader title="Sin-Erasing Deeds" subtitle="“Follow an ill-deed with a good deed, it will efface it.” (Tirmidhi)" right={<Pill label={`${erased} erased today`} tone="emerald" />} />
        {SIN_ERASERS.map((d) => (
          <Card key={d.id} variant={done[d.id] ? 'emerald' : 'glass'}>
            <Row gap={10} style={{ alignItems: 'flex-start' }}>
              <Icon name={d.icon} size={22} color={colors.gold} />
              <View style={{ flex: 1, gap: 4 }}>
                <T v="headlineSm">{d.title}</T>
                <T v="bodySm" color={colors.textMuted}>“{d.hadith}” ({d.source})</T>
              </View>
              <Check done={!!done[d.id]} onPress={() => toggle(d.id)} />
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd" color={colors.emeraldBright}>{d.gate}</T>
              <T v="labelMd" color={colors.gold}>+{d.noor} Noor</T>
            </Row>
          </Card>
        ))}

        <SectionHeader title="Daily Jannah Gate Quests" right={<Pill label={`${QUESTS.filter((q) => done[q.id]).length} of ${QUESTS.length} done`} tone="gold" />} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {FILTERS.map((f) => (
            <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
          ))}
        </ScrollView>
        {quests.map((q) => (
          <Card key={q.id} variant={done[q.id] ? 'emerald' : 'glass'}>
            <Row gap={10} style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 1, gap: 4 }}>
                <T v="headlineSm">{q.title}</T>
                <T v="bodySm" color={colors.textMuted}>“{q.body}”</T>
              </View>
              <Check done={!!done[q.id]} onPress={() => toggle(q.id)} />
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd" color={colors.emeraldBright}>{q.gate}{q.mins ? ` · ${q.mins}` : ''}</T>
              <T v="labelMd" color={colors.gold}>+{q.noor} Noor</T>
            </Row>
          </Card>
        ))}

        <Card variant="raised">
          <T v="headlineSm">Today’s Gate Fortification</T>
          <Row gap={10} style={{ flexWrap: 'wrap' }}>
            {[
              ['Bab As-Salat', 0.85],
              ['Bab As-Sadaqah', 1],
              ['Bab Adh-Dhikr', 0.6],
              ['Bab Al-Kazimeen', 0.9],
            ].map(([name, v]) => (
              <Inset key={name as string} style={{ width: '47%' }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T v="labelMd">{name}</T>
                  <T v="labelMd" color={colors.emeraldBright}>{Math.round((v as number) * 100)}%</T>
                </Row>
                <ProgressBar value={v as number} tone="emerald" />
              </Inset>
            ))}
          </Row>
        </Card>
      </Screen>
    </PremiumGate>
  );
}
