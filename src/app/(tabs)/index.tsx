// Home · Tariq tab (free). A daily dashboard: next prayer, Hijri date,
// quick actions, ayah of the day, calendar strip, upcoming Islamic events,
// progress, community and the original "Soul's Journey" content.
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { SoulJourney } from '@/components/SoulJourney';
import { Card, Chip, GhostButton, GoldButton, Icon, type IconName, IconButton, Inset, Pill, ProgressBar, Quote, Ring, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PRAYERS, USER } from '@/data/mock';
import { usePrayers } from '@/data/PrayerContext';
import { MOSQUES, useSocial } from '@/data/social';
import { AZKAR } from '@/data/azkar';
import { useDevotion } from '@/data/DevotionContext';
import { surahByNumber } from '@/data/quran';
import { HIJRI_MONTHS, fromHijri, sunnahFast, toHijri, upcomingEvents } from '@/lib/hijri';
import { useEntitlement } from '@/premium/EntitlementContext';
import type { FeatureId } from '@/premium/features';
import { colors, fonts, radius, space } from '@/theme/tokens';

const MOODS = ['Anxious', 'Neutral', 'Radiant Peace'] as const;

const ACTIONS: { icon: IconName; label: string; href: Href; feature?: FeatureId }[] = [
  { icon: 'book-open-page-variant', label: 'Quran', href: '/quran' },
  { icon: 'hands-pray', label: 'Azkar', href: '/azkar' },
  { icon: 'compass-outline', label: 'Qibla', href: '/prayer' },
  { icon: 'fingerprint', label: 'Tasbih', href: '/tasbih' },
  { icon: 'calendar-month-outline', label: 'Calendar', href: '/calendar' },
  { icon: 'mosque', label: 'Masjids', href: { pathname: '/ummah', params: { section: 'nearby' } } },
  { icon: 'account-group-outline', label: 'Ummah', href: '/ummah' },
  { icon: 'gate', label: '8 Gates', href: '/jannah' },
  { icon: 'key-variant', label: 'Deeds', href: '/deeds', feature: 'deeds' },
  { icon: 'flower-tulip-outline', label: 'Garden', href: '/garden', feature: 'garden' },
  { icon: 'handshake-outline', label: 'Suhbah', href: '/suhbah', feature: 'suhbah' },
  { icon: 'book-check-outline', label: 'Khatam', href: '/quran', feature: 'khatamPlan' },
];

const AYAHS = [
  { ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', en: 'For indeed, with hardship comes ease.', ref: 'Ash-Sharh 94:5' },
  { ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', en: 'Verily, in the remembrance of Allah do hearts find rest.', ref: 'Ar-Ra’d 13:28' },
  { ar: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ', en: 'And He is with you wherever you are.', ref: 'Al-Hadid 57:4' },
  { ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ', en: 'So remember Me; I will remember you.', ref: 'Al-Baqarah 2:152' },
  { ar: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', en: 'Indeed, Allah is with the patient.', ref: 'Al-Baqarah 2:153' },
  { ar: 'وَقُل رَّبِّ زِدْنِي عِلْمًا', en: 'And say: My Lord, increase me in knowledge.', ref: 'Ta-Ha 20:114' },
  { ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', en: 'Allah does not burden a soul beyond that it can bear.', ref: 'Al-Baqarah 2:286' },
];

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
  const { hasAccess } = useEntitlement();
  const { people, posts, threads } = useSocial();
  const [mood, setMood] = useState<(typeof MOODS)[number]>('Neutral');
  const devotion = useDevotion();
  const lastSurah = devotion.lastRead ? surahByNumber(devotion.lastRead.surah) : null;
  const azkarNow = AZKAR.find((c) => c.id === (now.getHours() < 12 ? 'morning' : now.getHours() < 20 ? 'evening' : 'sleep'))!;
  const azkarNowProgress = devotion.categoryProgress(azkarNow.id);

  const today = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [now.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const hijri = useMemo(() => toHijri(today), [today]);
  const events = useMemo(() => upcomingEvents(today, 6), [today]);
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3 + i)), [today]);
  const ayah = AYAHS[Math.floor(today.getTime() / 86400000) % AYAHS.length];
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
      <Row style={{ justifyContent: 'space-between', paddingVertical: space.sm }}>
        <Pressable onPress={() => router.navigate('/profile')}>
          <Avatar name="The Traveler" size={42} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <T v="arabic" color={colors.gold} style={{ fontSize: 26, lineHeight: 36 }}>طَرِيق</T>
          <T v="labelXs" color={colors.textMuted}>The Road to Jannah</T>
        </View>
        <View>
          <IconButton icon="bell-outline" onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'messages' } })} />
          {unread ? (
            <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.ember, alignItems: 'center', justifyContent: 'center' }}>
              <T v="labelXs" style={{ fontSize: 10 }}>{unread}</T>
            </View>
          ) : null}
        </View>
      </Row>

      {/* Hero: greeting, dates, next prayer countdown */}
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['#2A2140', '#14213D', '#0B1528']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: space.lg, gap: space.md }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <T v="bodyMd" color={colors.textMuted}>{greeting},</T>
              <T v="headlineMd">{USER.name}</T>
            </View>
            <Pill label={`${USER.noorToday} Noor`} tone="gold" icon="star-four-points" />
          </Row>
          <Row gap={10} style={{ flexWrap: 'wrap' }}>
            <Pill label={`${hijri.day} ${HIJRI_MONTHS[hijri.month - 1].en} ${hijri.year}`} tone="gold" icon="moon-waxing-crescent" />
            <Pill label={now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} tone="neutral" icon="calendar-outline" />
            <Pill label={USER.city} tone="emerald" icon="map-marker-outline" />
          </Row>

          <View style={{ alignItems: 'center', paddingVertical: space.sm }}>
            <T v="labelXs" color={colors.textMuted}>Next prayer · {next.name} at {next.time}</T>
            <T v="displayHero" style={{ fontSize: 48, lineHeight: 58, fontVariant: ['tabular-nums'] }} color={colors.goldBright}>{countdown}</T>
            <T v="arabic" style={{ fontSize: 20, lineHeight: 30 }} color={colors.textMuted}>{next.arabic}</T>
          </View>

          <Row style={{ justifyContent: 'space-between' }}>
            {PRAYERS.map((p) => {
              const s = states[p.id];
              const c = s === 'done' ? colors.emeraldBright : s === 'active' ? colors.gold : colors.textFaint;
              return (
                <View key={p.id} style={{ alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: c, alignItems: 'center', justifyContent: 'center', backgroundColor: s === 'done' ? colors.emeraldSoft : s === 'active' ? colors.goldSoft : 'transparent' }}>
                    <Icon name={s === 'done' ? 'check' : s === 'active' ? 'star-four-points' : 'clock-outline'} size={16} color={c} />
                  </View>
                  <T v="labelXs" color={c}>{p.name}</T>
                  <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>{p.time}</T>
                </View>
              );
            })}
          </Row>

          {active ? (
            <GoldButton label={`I prayed ${active.name}`} icon="check-circle-outline" onPress={() => markPrayed(active.id)} />
          ) : (
            <Pill label="All five prayers fulfilled today, alhamdulillah" tone="emerald" icon="check-decagram" center />
          )}
        </LinearGradient>
      </View>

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

      {/* Quick actions */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
        {ACTIONS.map((a) => {
          const locked = a.feature ? !hasAccess(a.feature) : false;
          return (
            <Pressable key={a.label} onPress={() => router.push(a.href)} style={({ pressed }) => ({ width: '25%', padding: 4, opacity: pressed ? 0.7 : 1 })}>
              <View style={{ alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: radius.lg, backgroundColor: colors.glass1, borderWidth: 1, borderColor: a.feature ? colors.goldStroke : colors.glassStroke }}>
                <Icon name={a.icon} size={24} color={a.feature ? colors.gold : colors.emeraldBright} />
                <T v="labelMd">{a.label}</T>
                {locked ? (
                  <View style={{ position: 'absolute', top: 6, right: 6 }}>
                    <Icon name="lock" size={12} color={colors.gold} />
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>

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

      {/* Ayah of the day */}
      <Card variant="gold" style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pill label="Ayah of the day" tone="gold" icon="book-open-variant" />
          <Icon name="share-variant-outline" size={18} color={colors.textMuted} />
        </Row>
        <T v="arabic" color={colors.goldBright} style={{ textAlign: 'center' }}>{ayah.ar}</T>
        <Quote text={ayah.en} source={ayah.ref} />
      </Card>

      {/* Hijri calendar strip */}
      <SectionHeader
        title={`${HIJRI_MONTHS[hijri.month - 1].en} ${hijri.year}`}
        subtitle={HIJRI_MONTHS[hijri.month - 1].ar}
        right={<GhostButton label="Calendar" icon="calendar-month-outline" onPress={() => router.push('/calendar')} />}
      />
      <Row gap={6}>
        {week.map((d) => {
          const h = toHijri(d);
          const isToday = d.toDateString() === today.toDateString();
          const fast = sunnahFast(d);
          return (
            <Pressable
              key={d.toISOString()}
              onPress={() => router.push('/calendar')}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, gap: 2, backgroundColor: isToday ? colors.gold : colors.glass1, borderWidth: 1, borderColor: isToday ? colors.gold : colors.glassStroke }}
            >
              <T v="labelXs" color={isToday ? colors.onGold : colors.textMuted} style={{ fontSize: 9 }}>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</T>
              <T v="headlineSm" color={isToday ? colors.onGold : colors.text}>{h.day}</T>
              <T v="labelXs" color={isToday ? 'rgba(7,11,20,0.6)' : colors.textFaint} style={{ fontSize: 9 }}>{d.getDate()}</T>
              <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: fast ? (isToday ? colors.onGold : colors.emeraldBright) : 'transparent' }} />
            </Pressable>
          );
        })}
      </Row>

      {fastToday || fastTomorrow ? (
        <Inset style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="silverware-variant" size={20} color={colors.emeraldBright} />
          <T v="bodySm" color={colors.text} style={{ flex: 1 }}>
            {fastToday ? `Today: ${fastToday}.` : ''} {fastTomorrow ? `Tomorrow: ${fastTomorrow}. Set your intention tonight.` : ''}
          </T>
        </Inset>
      ) : null}

      {/* Upcoming Islamic events */}
      <SectionHeader title="Upcoming Islamic events" right={<GhostButton label="All" onPress={() => router.push('/calendar')} />} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }} style={{ marginHorizontal: -space.margin }}>
        <View style={{ width: space.margin - 10 }} />
        {events.map((e) => (
          <Pressable key={e.id} onPress={() => router.push('/calendar')} style={{ width: 168 }}>
            <LinearGradient
              colors={e.major ? ['#0F3B30', '#0B1A24'] : ['#2A2140', '#111A2E']}
              style={{ borderRadius: radius.lg, padding: space.md, gap: 6, height: 176, borderWidth: 1, borderColor: e.major ? colors.emeraldStroke : colors.goldStroke }}
            >
              <Icon name={e.icon} size={26} color={e.major ? colors.emeraldBright : colors.gold} />
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={2}>{e.name}</T>
              <T v="bodySm" color={colors.textMuted}>{e.day} {HIJRI_MONTHS[e.month - 1].en}</T>
              <View style={{ flex: 1 }} />
              <Row gap={4} style={{ alignItems: 'flex-end' }}>
                <T v="headlineMd" color={e.major ? colors.emeraldBright : colors.gold}>{e.inDays}</T>
                <T v="bodySm" color={colors.textMuted} style={{ marginBottom: 3 }}>days · {e.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</T>
              </Row>
            </LinearGradient>
          </Pressable>
        ))}
        <View style={{ width: space.margin - 10 }} />
      </ScrollView>

      {daysToRamadan != null && daysToRamadan > 0 ? (
        <Card variant="emerald" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="moon-waning-crescent" size={30} color={colors.goldBright} />
          <View style={{ flex: 1 }}>
            <T v="headlineSm">Ramadan in {daysToRamadan} days</T>
            <T v="bodySm" color={colors.textMuted}>
              Expected around {ramadanStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Start preparing your heart.
            </T>
          </View>
        </Card>
      ) : null}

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
                <Avatar name={p.name} size={50} ring={p.online ? colors.emeraldBright : colors.textFaint} />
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

      <Card onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'messages' } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="message-text-outline" size={22} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>Messages</T>
          <T v="bodySm" color={colors.textMuted}>{unread ? `${unread} unread from your companions` : 'No new messages'}</T>
        </View>
        <Icon name="chevron-right" size={20} color={colors.textFaint} />
      </Card>

      {/* Original Soul's Journey */}
      <SoulJourney />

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

      <Card variant="gold" onPress={() => router.push('/jannah')} style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="headlineSm">Gates of Jannah</T>
          <Icon name="chevron-right" size={20} color={colors.gold} />
        </Row>
        <ProgressBar value={0.68} tone="mixed" />
        <T v="bodySm" color={colors.textMuted}>5 of 8 gates fortified · 68% attuned</T>
      </Card>
    </Screen>
  );
}
