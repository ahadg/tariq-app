// Quran index: Surah / Juz / Favorites tabs, reading plan and bookmarks (free;
// the Khatam reading plan is Tariq+).
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { AppHeader, Card, GoldButton, Icon, IconButton, type IconName, Pill, Ring, Row, Screen, T } from '@/components/ui';
import { khatamStatus } from '@/data/khatam';
import { minutesFor, useQuranSetup, useReadToday } from '@/data/quranSetup';
import { useFmtTime } from '@/lib/timeFormat';
import { ReciterFab } from '@/components/ReciterPicker';
import { ReaderSettingsSheet } from '@/components/ReaderSettings';
import { useDevotion } from '@/data/DevotionContext';
import { useHifz } from '@/data/hifz';
import { JUZ, SURAHS, TOTAL_PAGES, surahByNumber, type Surah } from '@/data/quran';
import { useEntitlement } from '@/premium/entitlement';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

type Tab = 'surah' | 'juz' | 'favorites';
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
  const learned = useHifz((h) => h.memorised[s.n]?.length ?? 0);
  return (
    <Pressable onPress={() => openSurah(s.n)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, opacity: pressed ? 0.6 : 1, borderBottomWidth: 1, borderBottomColor: colors.glassStroke })}>
      <NumberBadge n={s.n} />
      <View style={{ flex: 1 }}>
        <T v="bodyLg" style={{ fontFamily: fonts.semibold }}>{s.name}</T>
        <T v="bodySm" color={colors.textMuted}>
          {s.type} · {s.ayahs} ayahs · Juz {s.juz}
          {learned ? <T v="bodySm" color={colors.emeraldBright}>{learned === s.ayahs ? ' · Memorised ✓' : ` · Hifz ${learned}/${s.ayahs}`}</T> : null}
        </T>
      </View>
      <T v="arabic" style={{ fontSize: 22, lineHeight: 32 }} color={colors.gold}>{s.ar}</T>
    </Pressable>
  );
}

export default function QuranIndex() {
  const [tab, setTab] = useState<Tab>('surah');
  const [query, setQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const d = useDevotion();
  const { hasAccess } = useEntitlement();
  const planUnlocked = hasAccess('khatamPlan');

  const surahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter((s) => s.name.toLowerCase().replace(/[-’']/g, '').includes(q.replace(/[-’' ]/g, '')) || s.ar.includes(query.trim()) || String(s.n) === q);
  }, [query]);

  const last = d.lastRead ? surahByNumber(d.lastRead.surah) : null;

  // The first time the Quran opens, walk through the setup. Reminders are planned again on each visit.
  const setupDone = useQuranSetup((x) => x.done);
  const goal = useQuranSetup((x) => x.dailyAyahs);
  const readingTime = useQuranSetup((x) => x.time);
  const readToday = useReadToday();
  const { fmtTime } = useFmtTime();
  useEffect(() => {
    const check = () => {
      const st = useQuranSetup.getState();
      if (!st.done) router.push('/quran/setup');
      else st.replan();
    };
    if (useQuranSetup.persist.hasHydrated()) check();
    else return useQuranSetup.persist.onFinishHydration(check);
  }, []);

  const header = (
    <View style={{ gap: space.md }}>
      <AppHeader back subtitle="Quran" right={<IconButton icon="cog-outline" label="Quran settings" color={colors.gold} onPress={() => setSettingsOpen(true)} />} />
      <ReaderSettingsSheet scope="quran" visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Row style={{ backgroundColor: colors.glass1, borderRadius: radius.full, padding: 4, borderWidth: 1, borderColor: colors.glassStroke }}>
        {(['surah', 'juz', 'favorites'] as Tab[]).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, paddingVertical: 10, borderRadius: radius.full, alignItems: 'center', backgroundColor: tab === t ? colors.gold : 'transparent' }}>
            <T v="labelMd" color={tab === t ? colors.onGold : colors.textMuted}>{t === 'surah' ? 'Surah' : t === 'juz' ? 'Juz' : 'Favorites'}</T>
          </Pressable>
        ))}
      </Row>

      {/* Reading plan + continue reading + bookmarks, all the same size */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {(() => {
          const st = d.plan && planUnlocked ? khatamStatus(d.plan) : null;
          const pct = d.plan ? d.plan.pagesRead / TOTAL_PAGES : 0;
          return (
            <Pressable accessibilityRole="button" accessibilityLabel="Khatam Quran" onPress={() => router.push('/quran/khatam')} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
              <LinearGradient
                colors={st ? ['rgba(16,185,129,0.35)', 'rgba(17,26,46,0.95)'] : ['rgba(212,160,23,0.35)', 'rgba(17,26,46,0.95)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ width: SHELF_W + 40, height: SHELF_H, borderRadius: radius.lg, borderWidth: 1, borderColor: st ? colors.emeraldStroke : colors.goldStroke, padding: 14, justifyContent: 'space-between' }}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <T v="labelXs" color={st ? colors.emeraldBright : colors.gold}>Khatam Quran</T>
                  <Icon name={planUnlocked ? 'chevron-right' : 'lock-outline'} size={16} color={st ? colors.emeraldBright : colors.gold} />
                </Row>
                {st ? (
                  <Row gap={10}>
                    <Ring value={pct} size={58} stroke={5}>
                      <T v="labelMd">{Math.floor(pct * 100)}%</T>
                    </Ring>
                    <View style={{ flex: 1 }}>
                      <T v="headlineSm" numberOfLines={1}>{st.done ? 'Complete' : `Juz ${st.juz}`}</T>
                      <T v="bodySm" color={colors.textMuted} numberOfLines={2}>
                        {st.done ? 'Alhamdulillah' : st.leftToday ? `${st.leftToday} pages today` : st.isRestDay ? 'Rest day' : 'Today done ✓'}
                      </T>
                    </View>
                  </Row>
                ) : (
                  <View>
                    <T v="headlineSm">Finish the Quran</T>
                    <T v="bodySm" color={colors.textMuted} numberOfLines={2}>{planUnlocked ? 'Pick 7–90 days or your own' : 'Daily plans · Tariq+'}</T>
                  </View>
                )}
                <T v="labelMd" color={st ? colors.emeraldBright : colors.gold}>{st ? `Day ${st.day} of ${d.plan!.days}` : planUnlocked ? 'Start a plan' : 'See plans'}</T>
              </LinearGradient>
            </Pressable>
          );
        })()}
        {setupDone ? (
          <Card variant={readToday >= goal ? 'emerald' : 'glass'} onPress={() => (last && d.lastRead ? openSurah(last.n, d.lastRead.ayah) : openSurah(1))} style={{ width: SHELF_W, height: SHELF_H, justifyContent: 'space-between', gap: 0 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelXs" color={readToday >= goal ? colors.emeraldBright : colors.gold}>Today’s goal</T>
              <Icon name="target" size={16} color={readToday >= goal ? colors.emeraldBright : colors.gold} />
            </Row>
            <Row gap={10}>
              <Ring value={Math.min(1, readToday / Math.max(1, goal))} size={54} stroke={5}>
                <T v="labelMd">{Math.min(readToday, 999)}</T>
              </Ring>
              <View style={{ flex: 1 }}>
                <T v="headlineSm" numberOfLines={1}>{readToday >= goal ? 'Done ✓' : `${goal - readToday} left`}</T>
                <T v="bodySm" color={colors.textMuted} numberOfLines={1}>of {goal} ayahs</T>
              </View>
            </Row>
            <T v="labelMd" fit color={readToday >= goal ? colors.emeraldBright : colors.gold}>{readToday >= goal ? 'MashaAllah' : `≈ ${minutesFor(goal - readToday)} min · ${fmtTime(readingTime)}`}</T>
          </Card>
        ) : null}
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
