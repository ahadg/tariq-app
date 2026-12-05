// Quran index: Surah / Juz / Favorites tabs, reading plan and bookmarks (free;
// the Khatam reading plan is Tariq+).
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { AppHeader, Card, Chip, GhostButton, GoldButton, Icon, Pill, ProgressBar, Row, Screen, T } from '@/components/ui';
import { ReciterRow } from '@/components/ReciterRow';
import { useDevotion } from '@/data/DevotionContext';
import { JUZ, SURAHS, TOTAL_PAGES, surahByNumber, type Surah } from '@/data/quran';
import { useEntitlement } from '@/premium/entitlement';
import { openPaywall, PremiumBadge } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

type Tab = 'surah' | 'juz' | 'favorites';
const PLANS = [30, 60, 90];

const openSurah = (n: number, ayah?: number) => router.push({ pathname: '/quran/[surah]', params: { surah: String(n), ...(ayah ? { ayah: String(ayah) } : {}) } });

function NumberBadge({ n }: { n: number | string }) {
  return (
    <View style={{ width: 38, height: 38, borderRadius: 10, transform: [{ rotate: '45deg' }], borderWidth: 1, borderColor: colors.goldStroke, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.goldSoft }}>
      <View style={{ transform: [{ rotate: '-45deg' }] }}>
        <T v="labelMd" color={colors.gold}>{n}</T>
      </View>
    </View>
  );
}

function SurahRow({ s }: { s: Surah }) {
  return (
    <Pressable onPress={() => openSurah(s.n)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, opacity: pressed ? 0.6 : 1, borderBottomWidth: 1, borderBottomColor: colors.glassStroke })}>
      <NumberBadge n={s.n} />
      <View style={{ flex: 1 }}>
        <T v="bodyLg" style={{ fontFamily: fonts.semibold }}>{s.name}</T>
        <T v="bodySm" color={colors.textMuted}>{s.type} · {s.ayahs} ayahs · Juz {s.juz}</T>
      </View>
      <T v="arabic" style={{ fontSize: 22, lineHeight: 32 }} color={colors.gold}>{s.ar}</T>
    </Pressable>
  );
}

export default function QuranIndex() {
  const [tab, setTab] = useState<Tab>('surah');
  const [query, setQuery] = useState('');
  const d = useDevotion();
  const { hasAccess } = useEntitlement();
  const planUnlocked = hasAccess('khatamPlan');

  const surahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter((s) => s.name.toLowerCase().replace(/[-’']/g, '').includes(q.replace(/[-’' ]/g, '')) || s.ar.includes(query.trim()) || String(s.n) === q);
  }, [query]);

  const last = d.lastRead ? surahByNumber(d.lastRead.surah) : null;

  const header = (
    <View style={{ gap: space.md }}>
      <AppHeader back subtitle="Quran" right={<View />} />
      <Row style={{ backgroundColor: colors.glass1, borderRadius: radius.full, padding: 4, borderWidth: 1, borderColor: colors.glassStroke }}>
        {(['surah', 'juz', 'favorites'] as Tab[]).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, paddingVertical: 10, borderRadius: radius.full, alignItems: 'center', backgroundColor: tab === t ? colors.gold : 'transparent' }}>
            <T v="labelMd" color={tab === t ? colors.onGold : colors.textMuted}>{t === 'surah' ? 'Surah' : t === 'juz' ? 'Juz' : 'Favorites'}</T>
          </Pressable>
        ))}
      </Row>

      <ReciterRow />

      {/* Reading plan + continue reading + bookmarks */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        <Card variant={d.plan ? 'emerald' : 'gold'} style={{ width: 220 }} onPress={() => (planUnlocked ? undefined : openPaywall('khatamPlan'))}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineSm">Khatam Quran</T>
            <PremiumBadge feature="khatamPlan" />
          </Row>
          {d.plan ? (
            <>
              <T v="bodySm" color={colors.textMuted}>Day {d.planDay} of {d.plan.days} · {d.pagesPerDay} pages/day</T>
              <ProgressBar value={d.plan.pagesRead / TOTAL_PAGES} tone="emerald" />
              <Row gap={6}>
                <GhostButton label={`+${d.pagesPerDay} pages`} tone="emerald" onPress={() => d.logPages(d.pagesPerDay)} />
                <GhostButton label="Reset" onPress={d.cancelPlan} />
              </Row>
            </>
          ) : planUnlocked ? (
            <>
              <T v="bodySm" color={colors.textMuted}>Start a reading plan</T>
              <Row gap={6}>
                {PLANS.map((p) => (
                  <Chip key={p} label={`${p} days`} onPress={() => d.startPlan(p)} />
                ))}
              </Row>
            </>
          ) : (
            <T v="bodySm" color={colors.textMuted}>Finish the Quran in 30, 60 or 90 days with a daily target. Tap to unlock.</T>
          )}
        </Card>
        {last && d.lastRead ? (
          <Card style={{ width: 170 }} onPress={() => openSurah(last.n, d.lastRead!.ayah)}>
            <T v="headlineSm">{last.name}</T>
            <T v="bodySm" color={colors.textMuted}>{last.n}:{d.lastRead.ayah}</T>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd" color={colors.textMuted}>Last recitation</T>
              <Icon name="book-open-page-variant" size={18} color={colors.gold} />
            </Row>
          </Card>
        ) : null}
        {d.bookmarks.map((b) => {
          const s = surahByNumber(b.surah);
          return (
            <Card key={`${b.surah}:${b.ayah}`} style={{ width: 150 }} onPress={() => openSurah(b.surah, b.ayah)}>
              <T v="headlineSm" numberOfLines={1}>{s.name}</T>
              <T v="bodySm" color={colors.textMuted}>{b.surah}:{b.ayah}</T>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="labelMd" color={colors.textMuted}>Bookmark</T>
                <Icon name="bookmark" size={18} color={colors.emeraldBright} />
              </Row>
            </Card>
          );
        })}
      </ScrollView>

      {tab === 'surah' ? (
        <Row gap={8} style={{ backgroundColor: colors.recessed, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassStroke, paddingHorizontal: 12 }}>
          <Icon name="magnify" size={18} color={colors.textFaint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search surah by name or number"
            placeholderTextColor={colors.textFaint}
            style={{ flex: 1, height: 44, color: colors.text, fontFamily: fonts.regular }}
          />
        </Row>
      ) : null}
    </View>
  );

  if (tab === 'surah') {
    return (
      <Screen scroll={false}>
        <FlatList
          data={surahs}
          keyExtractor={(s) => String(s.n)}
          ListHeaderComponent={header}
          ListHeaderComponentStyle={{ marginBottom: space.sm }}
          renderItem={({ item, index }) => (
            <>
              {(index === 0 || surahs[index - 1].juz !== item.juz) && !query ? (
                <Row style={{ justifyContent: 'space-between', paddingTop: space.md, paddingBottom: 4 }}>
                  <T v="labelXs" color={colors.gold}>Juz {item.juz}</T>
                  <T v="labelXs" color={colors.textFaint}>Page {JUZ[item.juz - 1].page}</T>
                </Row>
              ) : null}
              <SurahRow s={item} />
            </>
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      {header}
      {tab === 'juz'
        ? JUZ.map((j) => {
            const s = surahByNumber(j.surah);
            return (
              <Pressable key={j.n} onPress={() => openSurah(j.surah, j.ayah)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, opacity: pressed ? 0.6 : 1, borderBottomWidth: 1, borderBottomColor: colors.glassStroke })}>
                <NumberBadge n={j.n} />
                <View style={{ flex: 1 }}>
                  <T v="bodyLg" style={{ fontFamily: fonts.semibold }}>Juz {j.n}</T>
                  <T v="bodySm" color={colors.textMuted}>Starts {s.name} {j.surah}:{j.ayah}</T>
                </View>
                <T v="labelMd" color={colors.textFaint}>p. {j.page}</T>
              </Pressable>
            );
          })
        : (
          <>
            {d.favoriteSurahs.length ? (
              d.favoriteSurahs.map((n) => <SurahRow key={n} s={surahByNumber(n)} />)
            ) : (
              <Card style={{ alignItems: 'center' }}>
                <Icon name="star-outline" size={28} color={colors.gold} />
                <T v="bodyMd" color={colors.textMuted}>Tap the star in any surah to add it here.</T>
              </Card>
            )}
            <Pill label="Suggested: Al-Kahf on Fridays, Al-Mulk before sleep" tone="gold" icon="lightbulb-on-outline" />
          </>
        )}
      {!planUnlocked ? <GoldButton label="Unlock Khatam reading plans" icon="star-four-points" onPress={() => openPaywall('khatamPlan')} /> : null}
    </Screen>
  );
}
