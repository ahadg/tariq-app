// Public member profile (free): the streaks and stats a person chose to share,
// badges, and a buddy streak with you. `/member/me` previews your own profile.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { Stars } from '@/components/Ambient';
import { Avatar } from '@/components/Avatar';
import { BuddyStreakPill, Flame, MilestoneCelebration } from '@/components/Streaks';
import { AppHeader, Card, GhostButton, GoldButton, Icon, type IconName, Pill, ProgressBar, Row, Screen, T } from '@/components/ui';
import { BUDDY_MILESTONES, dayKey, earnedMilestones, nextMilestone, useSocial, type Person, type ShareKey } from '@/data/social';
import { useMyStreaks } from '@/data/useMyStreaks';
import { useEntitlement } from '@/premium/EntitlementContext';
import { FREE_BUDDIES } from '@/premium/features';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

type StatTile = { key: ShareKey; label: string; value: string; sub: string; icon: IconName; color: string; streak?: boolean };

function tilesFor(p: Person): StatTile[] {
  const s = p.stats;
  return [
    { key: 'prayer', label: 'Prayer streak', value: `${s.prayerStreak}`, sub: 'days all 5 on time', icon: 'mosque', color: '#F5C869', streak: true },
    { key: 'tahajjud', label: 'Tahajjud', value: `${s.tahajjudStreak}`, sub: 'nights in a row', icon: 'moon-waning-crescent', color: '#A78BFA', streak: true },
    { key: 'tasbih', label: 'Tasbih', value: s.tasbihTotal.toLocaleString(), sub: `${s.tasbihStreak} day streak`, icon: 'fingerprint', color: '#4EDEA3' },
    { key: 'quran', label: 'Quran', value: `Juz ${s.quranJuz}`, sub: `${s.quranStreak} day streak`, icon: 'book-open-page-variant', color: '#60A5FA' },
    { key: 'deeds', label: 'Deeds this week', value: `${s.deedsThisWeek}`, sub: 'sunnah deeds logged', icon: 'key-variant', color: '#F472B6' },
  ];
}

function Tile({ t, index }: { t: StatTile; index: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 450, delay: index * 80, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  }, [v, index]);
  return (
    <Animated.View style={{ width: '48.5%', opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}>
      <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: `${t.color}55`, backgroundColor: `${t.color}12`, padding: 12, gap: 4 }}>
        <Row gap={6}>
          <Icon name={t.icon} size={16} color={t.color} />
          <T v="labelXs" color={t.color}>{t.label}</T>
        </Row>
        <Row gap={4}>
          {t.streak ? <Flame size={20} /> : null}
          <T v="headlineMd">{t.value}</T>
        </Row>
        <T v="bodySm" color={colors.textMuted}>{t.sub}</T>
      </View>
    </Animated.View>
  );
}

export default function MemberProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const social = useSocial();
  const mine = useMyStreaks();
  const { hasAccess } = useEntitlement();
  const [celebrate, setCelebrate] = useState<(typeof BUDDY_MILESTONES)[number] | null>(null);

  const isMe = id === 'me';
  const me: Person = {
    id: 'me',
    name: 'The Traveler',
    station: 'Al-Ghuraba',
    distanceKm: 0,
    online: true,
    status: 'Walking the road to Jannah',
    mutual: 0,
    isFriend: true,
    interests: ['Tahajjud', 'Quran'],
    stats: {
      prayerStreak: mine.streaks[0].days,
      tahajjudStreak: mine.streaks[1].days,
      tasbihStreak: mine.streaks[2].days,
      tasbihTotal: 98400,
      quranStreak: mine.streaks[3].days,
      quranJuz: 14,
      deedsThisWeek: 12,
    },
    shares: social.myShares,
  };
  const p = isMe ? me : social.person(id);
  if (!p) return null;

  const tiles = tilesFor(p).filter((t) => p.shares[t.key]);
  const hidden = tilesFor(p).length - tiles.length;
  const buddy = isMe ? undefined : social.buddyFor(p.id);
  const sentToday = buddy?.mineLast === dayKey();
  const next = buddy ? nextMilestone(buddy.days) : BUDDY_MILESTONES[0];
  const badges = buddy ? earnedMilestones(buddy.days) : [];
  const canAddBuddy = hasAccess('buddyUnlimited') || social.buddies.length < FREE_BUDDIES;

  const start = () => (canAddBuddy ? social.startBuddy(p.id) : openPaywall('buddyUnlimited'));
  const send = () => {
    const r = social.sendLight(p.id);
    if (r.milestone) setCelebrate(r.milestone);
  };

  return (
    <Screen>
      <AppHeader back subtitle={isMe ? 'Your public profile' : 'Member'} />

      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['#2A2140', '#14213D', '#0B1528']} style={{ padding: space.lg, alignItems: 'center', gap: 8 }}>
          <Stars count={16} />
          <Avatar name={p.name} size={84} ring={p.online ? colors.emeraldBright : colors.gold} />
          <T v="headlineMd">{p.name}</T>
          <T v="bodySm" color={colors.textMuted}>{p.station}{p.shares.distance && !isMe ? ` · ${p.distanceKm} km away` : ''}</T>
          <Row gap={6} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
            {p.interests.map((i) => (
              <Pill key={i} label={i} tone="gold" />
            ))}
          </Row>
          {!isMe ? (
            <Row gap={8} style={{ marginTop: 6 }}>
              <GhostButton label="Message" icon="message-text-outline" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} />
              {!p.isFriend ? <GhostButton label="Send Salam" icon="hand-wave-outline" tone="gold" onPress={() => social.addFriend(p.id)} /> : null}
            </Row>
          ) : null}
        </LinearGradient>
      </View>

      {/* Buddy streak */}
      {!isMe ? (
        <Card variant={buddy ? 'gold' : 'raised'} style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={8}>
              <Icon name="account-heart" size={20} color="#F472B6" />
              <T v="headlineSm">Buddy streak</T>
            </Row>
            {buddy ? <BuddyStreakPill days={buddy.days} warn={!sentToday} /> : null}
          </Row>
          {buddy ? (
            <>
              <T v="bodySm" color={colors.textMuted}>
                Send light every day: a prayer, a page of Quran or 33 tasbih done, then tap below. Miss a day and the flame goes out.
              </T>
              {next ? (
                <View style={{ gap: 4 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T v="labelMd" color={colors.textMuted}>Next: {next.title}</T>
                    <T v="labelMd" color={next.color}>{buddy.days}/{next.days} days · +{next.noor} Noor</T>
                  </Row>
                  <ProgressBar value={buddy.days / next.days} tone="mixed" />
                </View>
              ) : null}
              {badges.length ? (
                <Row gap={8} style={{ flexWrap: 'wrap' }}>
                  {badges.map((b) => (
                    <Pill key={b.days} label={`${b.title} · ${b.days}d`} tone="gold" icon={b.icon} />
                  ))}
                </Row>
              ) : null}
              <GoldButton label={sentToday ? 'Light sent today · see you tomorrow' : `Send today’s light to ${p.name.split(' ')[0]}`} icon={sentToday ? 'check-decagram' : 'fire'} onPress={send} />
            </>
          ) : (
            <>
              <T v="bodySm" color={colors.textMuted}>
                Keep each other going: both check in daily to grow a shared flame. Hit 3, 7, 14, 30 and 100 days for badges and Noor.
              </T>
              <GoldButton label={canAddBuddy ? `Start a streak with ${p.name.split(' ')[0]}` : 'Unlock more buddy streaks'} icon={canAddBuddy ? 'fire' : 'lock'} onPress={start} />
            </>
          )}
        </Card>
      ) : null}

      {/* Shared stats */}
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="headlineSm">{isMe ? 'What others see' : 'Inspiring stats'}</T>
        {isMe ? <GhostButton label="Edit sharing" icon="eye-settings-outline" onPress={() => router.navigate('/profile')} /> : null}
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
        {tiles.map((t, i) => (
          <Tile key={t.key} t={t} index={i} />
        ))}
      </View>
      {hidden ? (
        <Row gap={6}>
          <Icon name="eye-off-outline" size={14} color={colors.textFaint} />
          <T v="bodySm" color={colors.textFaint}>{isMe ? `${hidden} stat${hidden > 1 ? 's' : ''} hidden by your privacy settings` : `${p.name.split(' ')[0]} keeps ${hidden} stat${hidden > 1 ? 's' : ''} private`}</T>
        </Row>
      ) : null}

      {!isMe && ['zayd', 'maryam', 'ibrahim'].includes(p.id) ? (
        <Pressable onPress={() => router.push({ pathname: '/companion/[id]', params: { id: p.id } })}>
          <Row gap={6} style={{ justifyContent: 'center' }}>
            <Icon name="book-open-outline" size={16} color={colors.gold} />
            <T v="labelMd" color={colors.gold} style={{ fontFamily: fonts.semibold }}>Full spiritual ledger (Tariq+) ›</T>
          </Row>
        </Pressable>
      ) : null}

      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Shared to inspire, not to compare. Deeds are for Allah alone.</T>

      <MilestoneCelebration milestone={celebrate} name={p.name.split(' ')[0]} onClose={() => setCelebrate(null)} />
    </Screen>
  );
}
