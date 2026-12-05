// Quran index: Surah / Juz / Favorites tabs, reading plan and bookmarks (free;
// the Khatam reading plan is Tariq+).
import { router } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { AppHeader, Card, GoldButton, Icon, type IconName, Pill, ProgressBar, Row, Screen, T } from '@/components/ui';
import { ReciterFab } from '@/components/ReciterPicker';
import { useDevotion } from '@/data/DevotionContext';
import { JUZ, SURAHS, TOTAL_PAGES, surahByNumber, type Surah } from '@/data/quran';
import { useEntitlement } from '@/premium/entitlement';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

type Tab = 'surah' | 'juz' | 'favorites';
const PLANS = [30, 60, 90];
const SHELF_W = 160; // every card in the horizontal row is the same size
const SHELF_H = 148;

const openSurah = (n: number, ayah?: number) => router.push({ pathname: '/quran/[surah]', params: { surah: String(n), ...(ayah ? { ayah: String(ayah) } : {}) } });

// A diamond number badge. The rotated square sits inside a wider box so its
// corners never get clipped at the screen edge.
function NumberBadge({ n }: { n: number | string }) {
  return (
    <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 30, height: 30, borderRadius: 8, transform: [{ rotate: '45deg' }], borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft }} />
      <T v="labelMd" color={colors.gold}>{n}</T>
    </View>
  );
}

// One card in the horizontal row: icon on top, title and detail, footer at the bottom.
function ShelfCard({ icon, tint, variant, title, detail, footer, badge, onPress }: { icon: IconName; tint: string; variant?: 'glass' | 'gold' | 'emerald'; title: string; detail: string; footer: ReactNode; badge?: ReactNode; onPress?: () => void }) {
  return (
    <Card variant={variant} onPress={onPress} style={{ width: SHELF_W, height: SHELF_H, justifyContent: 'space-between', gap: 0 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: `${tint}22` }}>
          <Icon name={icon} size={18} color={tint} />
        </View>
        {badge}
      </Row>
      <View>
        <T v="headlineSm" numberOfLines={1}>{title}</T>
        <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{detail}</T>
      </View>
      {footer}
    </Card>
  );
}

function ShelfFooter({ label, icon, color }: { label: string; icon: IconName; color: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T v="labelMd" color={color}>{label}</T>
      <Icon name={icon} size={18} color={color} />
    </Row>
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

      {/* Reading plan + continue reading + bookmarks, all the same size */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {d.plan ? (
          <ShelfCard
            icon="flag-checkered"
            tint={colors.emeraldBright}
            variant="emerald"
            title="Khatam Quran"
            detail={`Day ${d.planDay} of ${d.plan.days} · ${d.pagesPerDay} p/day`}
            footer={
              <View style={{ gap: 8 }}>
                <ProgressBar value={d.plan.pagesRead / TOTAL_PAGES} tone="emerald" />
                <Row gap={6}>
                  <Pressable accessibilityRole="button" onPress={() => d.logPages(d.pagesPerDay)} style={{ flex: 1, paddingVertical: 5, borderRadius: radius.full, alignItems: 'center', backgroundColor: colors.emeraldSoft, borderWidth: 1, borderColor: colors.emeraldStroke }}>
                    <T v="labelMd" color={colors.emeraldBright}>+{d.pagesPerDay} pages</T>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Reset plan" onPress={d.cancelPlan} style={{ padding: 5, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
                    <Icon name="restart" size={16} color={colors.textMuted} />
                  </Pressable>
                </Row>
              </View>
            }
          />
        ) : planUnlocked ? (
          <ShelfCard
            icon="flag-checkered"
            tint={colors.gold}
            variant="gold"
            title="Khatam Quran"
            detail="Pick a reading plan"
            footer={
              <Row gap={6}>
                {PLANS.map((p) => (
                  <Pressable key={p} accessibilityRole="button" accessibilityLabel={`${p} day plan`} onPress={() => d.startPlan(p)} style={{ flex: 1, paddingVertical: 6, borderRadius: radius.full, alignItems: 'center', borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft }}>
                    <T v="labelMd" color={colors.gold}>{p}d</T>
                  </Pressable>
                ))}
              </Row>
            }
          />
        ) : (
          <ShelfCard
            icon="flag-checkered"
            tint={colors.gold}
            variant="gold"
            title="Khatam Quran"
            detail="30–90 day plans"
            badge={<Icon name="lock-outline" size={16} color={colors.gold} />}
            footer={<ShelfFooter label="Unlock Tariq+" icon="star-four-points" color={colors.gold} />}
            onPress={() => openPaywall('khatamPlan')}
          />
        )}
        {last && d.lastRead ? (
          <ShelfCard
            icon="book-open-page-variant"
            tint={colors.gold}
            title={last.name}
            detail={`Ayah ${last.n}:${d.lastRead.ayah}`}
            footer={<ShelfFooter label="Continue" icon="arrow-right" color={colors.gold} />}
            onPress={() => openSurah(last.n, d.lastRead!.ayah)}
          />
        ) : null}
        {d.bookmarks.map((b) => {
          const s = surahByNumber(b.surah);
          return (
            <ShelfCard
              key={`${b.surah}:${b.ayah}`}
              icon="bookmark"
              tint={colors.emeraldBright}
              title={s.name}
              detail={`Ayah ${b.surah}:${b.ayah}`}
              footer={<ShelfFooter label="Bookmark" icon="arrow-right" color={colors.emeraldBright} />}
              onPress={() => openSurah(b.surah, b.ayah)}
            />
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
      <View style={{ flex: 1 }}>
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
          contentContainerStyle={{ paddingBottom: 110 }}
        />
      </Screen>
      <ReciterFab />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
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
      <View style={{ height: 64 }} />
    </Screen>
    <ReciterFab />
    </View>
  );
}
