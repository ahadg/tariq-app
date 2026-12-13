// Home · Tariq tab (free). A daily dashboard: next prayer, Hijri date,
// quick actions, ayah of the day, calendar strip, upcoming Islamic events,
// progress, community and the original "Soul's Journey" content.
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { RECITERS } from '@/config';
import { SoulJourney } from '@/components/SoulJourney';
import { Card, Chip, GhostButton, GoldButton, Icon, type IconName, IconButton, Inset, Pill, ProgressBar, Quote, Ring, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PRAYERS, USER } from '@/data/mock';
import { usePrayers } from '@/data/PrayerContext';
import { currentPlace, usePrayerSettings } from '@/data/prayerSettings';
import { MOSQUES, useSocial } from '@/data/social';
import { AZKAR } from '@/data/azkar';
import { useDevotion } from '@/data/DevotionContext';
import { gateById } from '@/data/gates';
import { useJannah } from '@/data/JannahContext';
import { surahByNumber } from '@/data/quran';
import { getAyah } from '@/lib/quranText';
import type { Ayah } from '@/lib/quranText';
import { ALL_REFLECTIONS, reflectionIndexOfDay } from '@/data/reflections';
import { Stars } from '@/components/Ambient';
import { HomeFeatures } from '@/components/HomeFeatures';
import { useGoalAuto } from '@/components/GoalBits';
import { goalProgress, useGoals } from '@/data/goals';
import { LivePill } from '@/components/LivePill';
import { LogoBadge } from '@/components/Logo';
import { StreakBar } from '@/components/Streaks';
import { HIJRI_MONTHS, fromHijri, sunnahFast, toHijri, upcomingEvents } from '@/lib/hijri';
import { useEntitlement } from '@/premium/entitlement';
import type { FeatureId } from '@/premium/features';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { fmtTime } from '@/lib/timeFormat';

const MOODS = ['Anxious', 'Neutral', 'Radiant Peace'] as const;

type Action = { icon: IconName; label: string; href: Href; color: string; feature?: FeatureId };

// Quran and Goals get their own wide tiles. Khatam lives inside the Quran screen;
// Journey and Akhirah live inside Learn; the Garden became the Tawbah goal.
const ACTIONS_TOP: Action[] = [
  { icon: 'hands-pray', label: 'Azkar', href: '/azkar', color: '#4EDEA3' },
  { icon: 'weather-night', label: 'Sakinah', href: '/sakinah', color: '#818CF8' },
];
const ACTIONS: Action[] = [
  { icon: 'school-outline', label: 'Learn', href: '/learn', color: '#2DD4BF' },
  { icon: 'compass-outline', label: 'Qibla', href: '/qibla', color: '#60A5FA' },
  { icon: 'heart-pulse', label: 'Anxiety', href: { pathname: '/sakinah', params: { mood: 'anxiety' } }, color: '#FB7185' },
  { icon: 'calendar-month-outline', label: 'Calendar', href: '/calendar', color: '#FB923C' },
  { icon: 'handshake-outline', label: 'Suhbah', href: '/suhbah', color: '#4EDEA3', feature: 'suhbah' },
  { icon: 'history', label: 'Qada', href: '/qada', color: '#F5C869', feature: 'advancedLedger' },
];

const TAIL = (ACTIONS.length - 2) % 4;

function ActionTile({ a, locked }: { a: Action; locked?: boolean }) {
  return (
    <Pressable onPress={() => router.push(a.href)} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <View style={{ alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: radius.lg, backgroundColor: colors.glass1, borderWidth: 1, borderColor: colors.glassStroke }}>
        <View style={{ width: 38, height: 38, borderRadius: 14, backgroundColor: `${a.color}26`, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={a.icon} size={22} color={a.color} />
        </View>
        <T v="labelMd">{a.label}</T>
        {locked ? (
          <View style={{ position: 'absolute', top: 6, right: 6 }}>
            <Icon name="lock" size={11} color={colors.gold} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

// The line under "Quran" cycles through what the Quran section offers.
const QURAN_HIGHLIGHTS: { icon?: IconName; text: string }[] = [
  { text: 'القرآن الكريم' },
  { icon: 'account-voice', text: `${RECITERS.filter((r) => !r.translation).length} reciters` },
  { icon: 'translate', text: `${RECITERS.filter((r) => r.translation).length} languages` },
  { icon: 'flag-checkered', text: 'Khatam' },
  { icon: 'bookmark-multiple', text: 'Bookmarks' },
];

function QuranHighlights() {
  const [i, setI] = useState(0);
  const anim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const t = setInterval(() => {
      Animated.timing(anim, { toValue: 0, duration: 250, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
        setI((n) => (n + 1) % QURAN_HIGHLIGHTS.length);
        Animated.timing(anim, { toValue: 1, duration: 350, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      });
    }, 2600);
    return () => clearInterval(t);
  }, [anim]);
  const h = QURAN_HIGHLIGHTS[i];
  return (
    <View style={{ height: 24, justifyContent: 'center', overflow: 'hidden' }}>
      <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
        {h.icon ? (
          <>
            <Icon name={h.icon} size={12} color={colors.gold} />
            <T v="labelMd" color={colors.gold} style={{ fontSize: 11, lineHeight: 14, flexShrink: 0 }}>{h.text}</T>
          </>
        ) : (
          <T v="arabic" color={colors.gold} style={{ fontSize: 15, lineHeight: 24 }}>{h.text}</T>
        )}
      </Animated.View>
    </View>
  );
}

/** The Quran shortcut: twice as wide, gold, with a slow shine across it. */
function QuranTile() {
  const shine = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(170);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2200),
        Animated.timing(shine, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(shine, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shine]);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Quran: read, listen, reciters, translations, Khatam" onPress={() => router.push('/quran')} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.8 : 1 })}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flex: 1, minHeight: 84, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,213,107,0.55)' }}>
        <LinearGradient colors={['#3A2C0C', '#1E1A10', '#0F2A22']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* Faint open-book watermark */}
        <View pointerEvents="none" style={{ position: 'absolute', right: -10, bottom: -14 }}>
          <Icon name="book-open-variant" size={70} color="rgba(255,213,107,0.08)" />
        </View>
        {/* Moving shine */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -20, bottom: -20, width: 40, transform: [{ translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-60, w + 20] }) }, { rotate: '18deg' }] }}>
          <LinearGradient colors={['transparent', 'rgba(255,230,160,0.22)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10 }}>
          <LinearGradient colors={['#FFE29A', colors.gold, '#C9952F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', shadowColor: colors.gold, shadowOpacity: 0.6, shadowRadius: 10 }}>
            <Icon name="book-open-page-variant" size={24} color={colors.onGold} />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T v="headlineSm" color={colors.goldBright}>Quran</T>
            <QuranHighlights />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** The Goals shortcut: wide, with your current goal's streak (or an invite to start one). */
function GoalsTile() {
  const { goals } = useGoals();
  const auto = useGoalAuto();
  const g = goals[0];
  const p = g ? goalProgress(g, auto) : null;
  const c: [string, string] = g ? g.colors : ['#FDBA74', '#F472B6'];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={g ? `Goals: ${g.title}, day ${p!.day} of ${g.days}, ${p!.streak} day streak` : 'Goals: set a goal'} onPress={() => router.push(g && goals.length === 1 ? { pathname: '/goals/[id]', params: { id: g.id } } : '/goals')} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ flex: 1, minHeight: 84, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: `${c[1]}88` }}>
        <LinearGradient colors={[`${c[1]}40`, '#1A1630', '#101B31']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10 }}>
          <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={g ? g.icon : 'flag-checkered'} size={22} color={colors.onGold} />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T v="headlineSm" numberOfLines={1}>{g ? g.title : 'Goals'}</T>
            {g && p ? (
              <Row gap={3}>
                <Icon name="fire" size={12} color="#FB923C" />
                <T v="labelMd" color={c[0]} style={{ fontSize: 11 }}>{p.streak} · Day {p.day}/{g.days}</T>
              </Row>
            ) : (
              <T v="labelMd" color={c[0]} style={{ fontSize: 11 }}>Start a streak</T>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Next prayer by clock, using the (mock) prayer times. */
function nextPrayer(now: Date) {
  for (const p of PRAYERS) {
    const [h, m] = p.time.split(':').map(Number);
    const t = new Date(now);
    t.setHours(h, m, 0, 0);
    if (t > now) return { prayer: p, at: t };
  }
  const [h, m] = PRAYERS[0].time.split(':').map(Number);
  const t = new Date(now);
  t.setDate(t.getDate() + 1);
  t.setHours(h, m, 0, 0);
  return { prayer: PRAYERS[0], at: t };
}

export default function Home() {
  const now = useNow();
  const { states, fulfilled, active, markPrayed } = usePrayers();
  const place = currentPlace(usePrayerSettings());
  const { hasAccess } = useEntitlement();
  const { people, posts, threads } = useSocial();
  const [mood, setMood] = useState<(typeof MOODS)[number]>('Neutral');
  const devotion = useDevotion();
  const jannah = useJannah();
  const targetGate = jannah.targetGate ? gateById(jannah.targetGate) : undefined;
  const targetStats = targetGate ? jannah.stats(targetGate.id) : undefined;
  const lastSurah = devotion.lastRead ? surahByNumber(devotion.lastRead.surah) : null;
  const azkarNow = AZKAR.find((c) => c.id === (now.getHours() < 12 ? 'morning' : now.getHours() < 20 ? 'evening' : 'sleep'))!;
  const azkarNowProgress = devotion.categoryProgress(azkarNow.id);

  const today = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [now.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const hijri = useMemo(() => toHijri(today), [today]);
  const events = useMemo(() => upcomingEvents(today, 8), [today]);
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3 + i)), [today]);
  // Reflection of the day, browsable with prev/next. Resets to today's pick when the day changes.
  const dayIndex = useMemo(() => reflectionIndexOfDay(today), [today]);
  const [offset, setOffset] = useState(0);
  useEffect(() => setOffset(0), [dayIndex]);
  const N = ALL_REFLECTIONS.length;
  const reflectionIdx = (((dayIndex + offset) % N) + N) % N;
  const reflection = ALL_REFLECTIONS[reflectionIdx];
  const reflectionAyah = useMemo(() => {
    const [su, from, to] = reflection.ref;
    const ayahs = Array.from({ length: to - from + 1 }, (_, i) => getAyah(su, from + i)).filter((a): a is Ayah => !!a);
    return { ar: ayahs.map((a) => a.ar).join(' ۝ '), en: ayahs.map((a) => a.en).join(' ') };
  }, [reflection]);
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const fastToday = sunnahFast(today);
  const fastTomorrow = sunnahFast(tomorrow);

  const { prayer: next, at } = nextPrayer(now);
  const diff = Math.max(0, Math.floor((at.getTime() - now.getTime()) / 1000));
  const countdown = `${pad(Math.floor(diff / 3600))}:${pad(Math.floor((diff % 3600) / 60))}:${pad(diff % 60)}`;
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Sabah al-khayr' : hour < 18 ? 'As-salamu alaykum' : 'Masa’ al-khayr';

  const online = people.filter((p) => p.online && p.isFriend);
  const unread = threads.reduce((a, t) => a + t.unread, 0);
  const topPost = posts[0];
  const daysToRamadan = events.find((e) => e.id === 'ramadan')?.inDays;
  const ramadanStart = fromHijri({ year: hijri.month >= 9 ? hijri.year + 1 : hijri.year, month: 9, day: 1 });

  return (
    <Screen>
      {/* Header */}
      <Row style={{ justifyContent: 'space-between' }}>
        <LogoBadge size={44} />
        <LivePill />
        <Row gap={10}>
          <View>
            <IconButton icon="bell-outline" onPress={() => router.navigate('/messages')} />
            {unread ? (
              <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.ember, alignItems: 'center', justifyContent: 'center' }}>
                <T v="labelXs" style={{ fontSize: 10 }}>{unread}</T>
              </View>
            ) : null}
          </View>
          <IconButton icon="account-outline" onPress={() => router.navigate('/profile')} />
        </Row>
      </Row>

      {/* Compact hero: greeting, dates, next prayer, today's prayers */}
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['#2A2140', '#14213D', '#0B1528']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: space.md, paddingVertical: 14, gap: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{greeting}, <T v="bodySm" style={{ fontFamily: fonts.semibold }}>{USER.name}</T></T>
              <T v="labelMd" color={colors.gold} numberOfLines={1}>
                {hijri.day} {HIJRI_MONTHS[hijri.month - 1].en} {hijri.year} · {now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · {place.name}
              </T>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Prayer times and Adhan settings" hitSlop={8} onPress={() => router.push('/prayer-settings')}
              style={({ pressed }) => ({ width: 32, height: 32, marginLeft: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: pressed ? colors.goldSoft : 'rgba(255,255,255,0.04)' })}>
              <Icon name="bullhorn-outline" size={16} color={colors.gold} />
            </Pressable>
          </Row>

          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View>
              <T v="labelXs" color={colors.textMuted}>Next · {next.name} {fmtTime(next.time)}</T>
              <T v="displayHero" style={{ fontSize: 34, lineHeight: 40, fontVariant: ['tabular-nums'] }} color={colors.goldBright}>{countdown}</T>
            </View>
            {active ? (
              <Pressable onPress={() => markPrayed(active.id)} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
                <LinearGradient colors={[colors.goldBright, colors.gold]} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 40, borderRadius: radius.full }}>
                  <Icon name="check-circle-outline" size={18} color={colors.onGold} />
                  <T v="labelMd" color={colors.onGold}>Prayed {active.name}</T>
                </LinearGradient>
              </Pressable>
            ) : (
              <Pill label={`${fulfilled}/5 prayed`} tone={fulfilled === 5 ? 'emerald' : 'neutral'} icon="check-decagram" />
            )}
          </Row>

          <Row style={{ justifyContent: 'space-between' }}>
            {PRAYERS.map((p) => {
              const s = states[p.id];
              const c = s === 'done' ? colors.emeraldBright : s === 'active' ? colors.gold : colors.textFaint;
              return (
                <Row key={p.id} gap={4}>
                  <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: c, alignItems: 'center', justifyContent: 'center', backgroundColor: s === 'done' ? colors.emeraldSoft : s === 'active' ? colors.goldSoft : 'transparent' }}>
                    {s === 'done' ? <Icon name="check" size={11} color={c} /> : null}
                  </View>
                  <T v="labelXs" color={c} style={{ fontSize: 9 }}>{p.name}</T>
                </Row>
              );
            })}
          </Row>
        </LinearGradient>
      </View>

      {/* Streaks: always visible right under the hero */}
      <StreakBar onPress={() => router.navigate('/profile')} />

      {/* Main features, then the rest as a grid */}
      <HomeFeatures />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, marginTop: -8 }}>
        <View style={{ width: '50%', padding: 4 }}>
          <QuranTile />
        </View>
        {ACTIONS_TOP.map((a) => (
          <View key={a.label} style={{ width: '25%', padding: 4 }}>
            <ActionTile a={a} />
          </View>
        ))}
        <View style={{ width: '50%', padding: 4 }}>
          <GoalsTile />
        </View>
        {ACTIONS.map((a, i) => (
          // Two tiles sit beside Goals, then rows of four; a short last row stretches to fill.
          <View key={a.label} style={{ width: TAIL && i >= ACTIONS.length - TAIL ? `${100 / TAIL}%` : '25%', padding: 4 }}>
            <ActionTile a={a} locked={a.feature ? !hasAccess(a.feature) : false} />
          </View>
        ))}
      </View>

      {/* Hijri calendar strip (compact) + upcoming Islamic events */}
      <View style={{ gap: 8 }}>
        <Pressable onPress={() => router.push('/calendar')} hitSlop={6}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={6}>
              <Icon name="calendar-month-outline" size={16} color={colors.gold} />
              <T v="labelMd">{HIJRI_MONTHS[hijri.month - 1].en} {hijri.year}</T>
              <T v="arabic" color={colors.textMuted} style={{ fontSize: 13, lineHeight: 20 }}>{HIJRI_MONTHS[hijri.month - 1].ar}</T>
            </Row>
            <T v="labelMd" color={colors.gold}>Calendar ›</T>
          </Row>
        </Pressable>
        <Row gap={4}>
          {week.map((d) => {
            const h = toHijri(d);
            const isToday = d.toDateString() === today.toDateString();
            const fast = sunnahFast(d);
            return (
              <Pressable
                key={d.toISOString()}
                onPress={() => router.push('/calendar')}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 5, borderRadius: radius.md, backgroundColor: isToday ? colors.gold : colors.glass1, borderWidth: 1, borderColor: isToday ? colors.gold : colors.glassStroke }}
              >
                <T v="labelXs" color={isToday ? colors.onGold : colors.textMuted} style={{ fontSize: 9, lineHeight: 12 }}>{d.toLocaleDateString('en-GB', { weekday: 'narrow' })} {d.getDate()}</T>
                <T v="bodyMd" color={isToday ? colors.onGold : colors.text} style={{ fontFamily: fonts.bold, lineHeight: 20 }}>{h.day}</T>
                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: fast ? (isToday ? colors.onGold : colors.emeraldBright) : 'transparent' }} />
              </Pressable>
            );
          })}
        </Row>
        {fastToday || fastTomorrow ? (
          <Row gap={6}>
            <Icon name="silverware-variant" size={14} color={colors.emeraldBright} />
            <T v="labelMd" color={colors.textMuted} style={{ flex: 1 }} numberOfLines={2}>
              {fastToday ? `Today: ${fastToday}.` : ''} {fastTomorrow ? `Tomorrow: ${fastTomorrow}.` : ''}
            </T>
          </Row>
        ) : null}
      </View>

      <SectionHeader title="Upcoming Islamic events" right={<GhostButton label="All" onPress={() => router.push('/calendar')} />} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -space.margin, marginTop: -6 }}>
        <View style={{ width: space.margin - 8 }} />
        {events.map((e) => (
          <Pressable key={e.id} onPress={() => router.push('/calendar')} style={{ width: 138 }}>
            <LinearGradient
              colors={e.major ? ['#0F3B30', '#0B1A24'] : ['#2A2140', '#111A2E']}
              style={{ borderRadius: radius.lg, padding: 12, gap: 4, height: 128, borderWidth: 1, borderColor: e.major ? colors.emeraldStroke : colors.goldStroke }}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <Icon name={e.icon} size={20} color={e.major ? colors.emeraldBright : colors.gold} />
                <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>{e.day} {HIJRI_MONTHS[e.month - 1].en}</T>
              </Row>
              <T v="bodySm" style={{ fontFamily: fonts.semibold }} numberOfLines={2}>{e.name}</T>
              <View style={{ flex: 1 }} />
              <Row gap={4} style={{ alignItems: 'flex-end' }}>
                <T v="headlineSm" color={e.major ? colors.emeraldBright : colors.gold}>{e.inDays === 0 ? 'Today' : e.inDays}</T>
                {e.inDays === 0 ? null : <T v="labelXs" color={colors.textMuted} style={{ marginBottom: 3 }}>{e.inDays === 1 ? 'day' : 'days'} · {e.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</T>}
              </Row>
            </LinearGradient>
          </Pressable>
        ))}
        <View style={{ width: space.margin - 8 }} />
      </ScrollView>

      {/* Quran + Azkar shortcuts */}
      <Row gap={10}>
        <Card
          variant="raised"
          style={{ flex: 1 }}
          onPress={() =>
            lastSurah && devotion.lastRead
              ? router.push({ pathname: '/quran/[surah]', params: { surah: String(lastSurah.n), ayah: String(devotion.lastRead.ayah) } })
              : router.push('/quran')
          }
        >
          <Icon name="book-open-page-variant" size={22} color={colors.gold} />
          <T v="labelXs" color={colors.textMuted}>Continue reading</T>
          <T v="headlineSm" numberOfLines={1}>{lastSurah?.name ?? 'Al-Fatihah'}</T>
          <T v="bodySm" color={colors.textMuted}>{lastSurah ? `${lastSurah.n}:${devotion.lastRead?.ayah}` : 'Start today'}</T>
        </Card>
        <Card variant="emerald" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/azkar/[id]', params: { id: azkarNow.id } })}>
          <Icon name={azkarNow.icon} size={22} color={colors.emeraldBright} />
          <T v="labelXs" color={colors.textMuted}>Azkar now</T>
          <T v="headlineSm" numberOfLines={1}>{azkarNow.title.replace(' Azkar', '')}</T>
          <T v="bodySm" color={colors.textMuted}>{azkarNowProgress.done}/{azkarNowProgress.total} today</T>
        </Card>
      </Row>

      {/* Mood check-in */}
      <Card style={{ gap: 10 }}>
        <T v="labelXs" color={colors.textMuted}>How is your heart today?</T>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {MOODS.map((m) => (
            <Chip key={m} label={m} active={mood === m} onPress={() => setMood(m)} />
          ))}
        </Row>
        <T v="bodySm" color={colors.textMuted}>
          {mood === 'Anxious'
            ? 'Try: “Hasbunallahu wa ni’mal wakeel”. Allah is sufficient for us.'
            : mood === 'Radiant Peace'
              ? 'Alhamdulillah. Share that light with someone in the Ummah today.'
              : 'A small consistent deed is beloved to Allah. Start with 33 tasbih.'}
        </T>
      </Card>

      {/* Dunya & Akhirah: reflection of the day */}
      <Pressable onPress={() => router.push({ pathname: '/akhirah', params: { id: reflection.id } })}>
        <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
          <LinearGradient colors={reflection.theme.colors} style={{ padding: space.lg, gap: 12 }}>
            <Stars count={12} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Pill label={offset === 0 ? 'Reflection of the day' : 'Reflection'} tone="gold" icon="timer-sand" />
              <T v="labelMd" color={colors.textMuted}>{reflection.theme.title}</T>
            </Row>
            <T v="quran" color={colors.goldBright} style={{ textAlign: 'center', fontSize: 24, lineHeight: 48 }} numberOfLines={3}>{reflectionAyah.ar}</T>
            <T v="quote" color={colors.text} numberOfLines={4}>“{reflectionAyah.en}”</T>
            <T v="bodySm" color={colors.textMuted} numberOfLines={2}>{reflection.reminder}</T>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd" color={colors.gold}>
                {surahByNumber(reflection.ref[0]).name} {reflection.ref[0]}:{reflection.ref[1]}{reflection.ref[2] > reflection.ref[1] ? `–${reflection.ref[2]}` : ''}
              </T>
              <T v="labelMd" color={colors.emeraldBright}>Reflect ›</T>
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous ayah" hitSlop={8} onPress={() => setOffset((o) => o - 1)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 10, height: 32, borderRadius: radius.full, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: pressed ? colors.goldSoft : 'rgba(255,255,255,0.04)' })}>
                <Icon name="chevron-left" size={18} color={colors.gold} />
                <T v="labelMd" color={colors.gold}>Prev</T>
              </Pressable>
              <Pressable hitSlop={8} disabled={offset === 0} onPress={() => setOffset(0)}>
                <T v="labelXs" color={colors.textMuted}>{offset === 0 ? `${reflectionIdx + 1} / ${N}` : `${reflectionIdx + 1} / ${N} · Today`}</T>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Next ayah" hitSlop={8} onPress={() => setOffset((o) => o + 1)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 10, height: 32, borderRadius: radius.full, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: pressed ? colors.goldSoft : 'rgba(255,255,255,0.04)' })}>
                <T v="labelMd" color={colors.gold}>Next</T>
                <Icon name="chevron-right" size={18} color={colors.gold} />
              </Pressable>
            </Row>
          </LinearGradient>
        </View>
      </Pressable>

      {/* {daysToRamadan != null && daysToRamadan > 0 ? (
        <Card variant="emerald" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="moon-waning-crescent" size={30} color={colors.goldBright} />
          <View style={{ flex: 1 }}>
            <T v="headlineSm">Ramadan in {daysToRamadan} days</T>
            <T v="bodySm" color={colors.textMuted}>
              Expected around {ramadanStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Start preparing your heart.
            </T>
          </View>
        </Card>
      ) : null} */}

      {/* Today's progress */}
      <SectionHeader title="Today’s progress" />
      <Row gap={10}>
        {[
          { label: 'Prayers', value: fulfilled / 5, text: `${fulfilled}/5` },
          { label: 'Dhikr', value: 340 / 500, text: '340' },
          { label: 'Streak', value: 12 / 30, text: '12d' },
        ].map((s) => (
          <Card key={s.label} style={{ flex: 1, alignItems: 'center', padding: 12 }}>
            <Ring value={s.value} size={74} stroke={7}>
              <T v="bodyMd" style={{ fontFamily: fonts.bold }}>{s.text}</T>
            </Ring>
            <T v="labelXs" color={colors.textMuted}>{s.label}</T>
          </Card>
        ))}
      </Row>

      {/* Nearby friends */}
      <SectionHeader
        title="Friends nearby"
        subtitle={`${online.length} online · ${MOSQUES[0].name} ${MOSQUES[0].distanceKm} km`}
        right={<GhostButton label="See all" onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'nearby' } })} />}
      />
      <Card onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'nearby' } })} style={{ gap: space.md }}>
        <Row gap={14}>
          {people.filter((p) => p.isFriend).map((p) => (
            <View key={p.id} style={{ alignItems: 'center', gap: 4, width: 64 }}>
              <View>
                <Avatar name={p.name} id={p.id} size={50} ring={p.online ? colors.emeraldBright : colors.textFaint} />
                {p.online ? <View style={{ position: 'absolute', right: 1, bottom: 1, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.emeraldBright, borderWidth: 2, borderColor: colors.void }} /> : null}
              </View>
              <T v="labelMd" numberOfLines={1}>{p.name.split(' ')[0]}</T>
              <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>{p.distanceKm} km</T>
            </View>
          ))}
        </Row>
        <Inset style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="mosque" size={18} color={colors.gold} />
          <T v="bodySm" style={{ flex: 1 }}>{online[0]?.name.split(' ')[0] ?? 'Friends'} and {MOSQUES[0].attending - 1} others: {MOSQUES[0].next}</T>
        </Inset>
      </Card>

      {/* Daily post */}
      <SectionHeader
        title="From the Ummah"
        right={<GhostButton label="Share yours" icon="pencil-outline" tone="gold" onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'feed' } })} />}
      />
      {topPost ? (
        <Card variant="raised" onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'feed' } })}>
          <Row gap={10}>
            <Avatar name={topPost.author} size={36} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{topPost.author}</T>
              <T v="bodySm" color={colors.textMuted}>{topPost.time} ago</T>
            </View>
          </Row>
          <T v="bodyMd" numberOfLines={3}>{topPost.text}</T>
          <Row gap={14}>
            <T v="labelMd" color={colors.emeraldBright}>🤲 {topPost.reactions.ameen}</T>
            <T v="labelMd" color={colors.gold}>🤍 {topPost.reactions.jazak}</T>
            <T v="labelMd" color={colors.textMuted}>{topPost.comments} comments</T>
          </Row>
        </Card>
      ) : null}

      {/* <Card onPress={() => router.navigate('/messages')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="message-text-outline" size={22} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>Messages</T>
          <T v="bodySm" color={colors.textMuted}>{unread ? `${unread} unread from your companions` : 'No new messages'}</T>
        </View>
        <Icon name="chevron-right" size={20} color={colors.textFaint} />
      </Card> */}

      {/* Original Soul's Journey */}
      {/* <SoulJourney /> */}

      {/* <Card variant="raised">
        <Row gap={8}>
          <Icon name="heart-outline" size={18} color={colors.gold} />
          <T v="headlineSm">Aspiration & Sakinah</T>
        </Row>
        <T v="arabic" style={{ fontSize: 22, lineHeight: 36, textAlign: 'center' }} color={colors.gold}>
          يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً
        </T>
        <Quote text="O tranquil soul! Return to your Lord, well-pleased and well-pleasing." source="Surah Al-Fajr 89:27–28" />
      </Card>

      <Card variant="gold" onPress={() => router.push('/jannah')} style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={8}>
            <Icon name="gate" size={20} color={targetGate?.color ?? colors.gold} />
            <T v="headlineSm">{targetGate ? targetGate.name : 'Gates of Jannah'}</T>
          </Row>
          {hasAccess('jannah') ? <Icon name="chevron-right" size={20} color={colors.gold} /> : <Pill label="Tariq+" tone="gold" icon="lock" />}
        </Row>
        {targetGate ? (
          <>
            <ProgressBar value={targetStats && targetStats.todayTotal ? targetStats.todayDone / targetStats.todayTotal : 0} tone="mixed" />
            <T v="bodySm" color={colors.textMuted}>
              Today {targetStats?.todayDone}/{targetStats?.todayTotal} deeds · {targetStats?.streak} day streak
            </T>
          </>
        ) : (
          <T v="bodySm" color={colors.textMuted}>Choose a gate to aim for and do the deeds that open it.</T>
        )}
      </Card> */}
    </Screen>
  );
}
