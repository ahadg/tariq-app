// Public member profile (free): the streaks and stats a person chose to share,
// badges, and a buddy streak with you. `/member/me` previews your own profile.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { Stars } from '@/components/Ambient';
import { Avatar, MyAvatar } from '@/components/Avatar';
import { BuddyStreakPill, Flame } from '@/components/Streaks';
import { BuddySettingsSheet } from '@/components/BuddyStreaks';
import { AppHeader, Card, GhostButton, GoldButton, Icon, IconButton, type IconName, Pill, ProgressBar, Row, Screen, T } from '@/components/ui';
import { BUDDY_MILESTONES, buddyDeeds, buddySummary, earnedMilestones, nextMilestone, useSocial, type Person, type ShareKey } from '@/data/social';
import { STREAK_DEEDS, dayKey, deedInfo, useBuddySettings, type StreakDeed } from '@/data/buddyStreaks';
import { useTestMode } from '@/data/testMode';
import { ServerMember } from '@/components/ServerMember';
import { isServerId } from '@/server/people';
import { useMyStreaks } from '@/data/useMyStreaks';
import { useEntitlement } from '@/premium/entitlement';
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

/** Real members (server ids) get the server page; `me` and the sample people stay local. */
export default function MemberProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return isServerId(id) ? <ServerMember id={id} /> : <SampleMember id={id} />;
}

function SampleMember({ id }: { id: string }) {
  const social = useSocial();
  const mine = useMyStreaks();
  const { hasAccess } = useEntitlement();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pick, setPick] = useState<StreakDeed[]>(['prayer', 'quran']);
  const bs = useBuddySettings();
  const testMode = useTestMode((x) => x.on);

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
  const sum = buddy ? buddySummary(buddy) : null;
  const deeds = buddy ? buddyDeeds(buddy) : [];
  const next = sum ? nextMilestone(sum.days) : BUDDY_MILESTONES[0];
  const badges = sum ? earnedMilestones(sum.days) : [];
  const first = p.name.split(' ')[0];
  const togglePick = (d: StreakDeed) => setPick((x) => (x.includes(d) ? (x.length > 1 ? x.filter((y) => y !== d) : x) : [...x, d]));
  const canAddBuddy = hasAccess('buddyUnlimited') || social.buddies.length < FREE_BUDDIES;

  const start = () => (canAddBuddy ? social.startBuddy(p.id, pick) : openPaywall('buddyUnlimited'));
  const picker = (
    <Row gap={6} style={{ flexWrap: 'wrap' }}>
      {STREAK_DEEDS.map((d) => {
        const on = pick.includes(d.id);
        return (
          <Pressable key={d.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => togglePick(d.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: on ? d.color : colors.glassStrokeStrong, backgroundColor: on ? `${d.color}22` : 'transparent' }}>
            <Icon name={on ? 'check' : d.icon} size={15} color={on ? d.color : colors.textMuted} />
            <T v="labelMd" color={on ? d.color : colors.textMuted}>{d.label}</T>
          </Pressable>
        );
      })}
    </Row>
  );

  return (
    <Screen>
      <AppHeader back subtitle={isMe ? 'Your public profile' : 'Member'} />

      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['#2A2140', '#14213D', '#0B1528']} style={{ padding: space.lg, alignItems: 'center', gap: 8 }}>
          <Stars count={16} />
          {isMe ? <MyAvatar size={84} ring={colors.emeraldBright} fallbackName={p.name} /> : <Avatar name={p.name} id={p.id} size={84} ring={p.online ? colors.emeraldBright : colors.gold} />}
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

      {/* Streaks together: one flame per shared deed */}
      {!isMe ? (
        <Card variant={buddy ? 'gold' : 'raised'} style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={8}>
              <Icon name="account-heart" size={20} color="#F472B6" />
              <T v="headlineSm">Streaks together</T>
            </Row>
            <Row gap={6}>
              {sum ? <BuddyStreakPill days={sum.days} warn={sum.warn} /> : null}
              <IconButton icon="bell-cog-outline" label="Streak reminders" color={colors.gold} onPress={() => setSettingsOpen(true)} />
            </Row>
          </Row>
          {buddy && !editing ? (
            <>
              <T v="bodySm" color={colors.textMuted}>Each deed counts by itself when you both do it today. {first} only sees done or not done.</T>
              {deeds.map((d) => {
                const info = deedInfo(d.deed);
                const status = d.both ? 'Both done today ✓' : d.theirs ? `${first} did it · your turn` : d.mine ? `You did it · waiting for ${first}` : 'Neither yet today';
                const askShare = d.deed === 'prayer' && !d.mine && bs.shareMode === 'ask' && bs.prayerAskedOn === dayKey() && bs.prayerSharedOn !== dayKey();
                return (
                  <View key={d.deed} style={{ gap: 6, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: d.both ? `${info.color}88` : colors.glassStroke, backgroundColor: d.both ? `${info.color}14` : colors.glass1 }}>
                    <Row gap={10}>
                      <Icon name={info.icon} size={20} color={info.color} />
                      <View style={{ flex: 1 }}>
                        <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{info.label}</T>
                        <T v="bodySm" color={d.both ? colors.emeraldBright : d.atRisk && !d.mine ? colors.ember : colors.textMuted}>{status}</T>
                      </View>
                      <Row gap={3}>
                        <Flame size={18} active={d.days > 0} />
                        <T v="headlineSm">{d.days}</T>
                      </Row>
                    </Row>
                    {askShare ? <GhostButton label={`Tell ${first} you prayed all five`} icon="send" tone="gold" onPress={() => bs.set({ prayerSharedOn: dayKey() })} /> : null}
                    {testMode && !d.theirs ? <GhostButton label={`Test: ${first} ${info.did}`} icon="flask-outline" onPress={() => social.markTheirs(p.id, d.deed)} /> : null}
                  </View>
                );
              })}
              {next && sum ? (
                <View style={{ gap: 4 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T v="labelMd" color={colors.textMuted}>Next badge: {next.title}</T>
                    <T v="labelMd" color={next.color}>{sum.days}/{next.days} days</T>
                  </Row>
                  <ProgressBar value={sum.days / next.days} tone="mixed" />
                </View>
              ) : null}
              {badges.length ? (
                <Row gap={8} style={{ flexWrap: 'wrap' }}>
                  {badges.map((m) => (
                    <Pill key={m.days} label={`${m.title} · ${m.days}d`} tone="gold" icon={m.icon} />
                  ))}
                </Row>
              ) : null}
              <GhostButton label="Change shared deeds" icon="pencil-outline" onPress={() => { setPick(deeds.map((d) => d.deed)); setEditing(true); }} />
            </>
          ) : buddy ? (
            <>
              <T v="bodySm" color={colors.textMuted}>Which deeds do you keep together? Removing one ends its streak.</T>
              {picker}
              <GoldButton label="Save" icon="check" onPress={() => { social.setBuddyDeeds(p.id, pick); setEditing(false); }} />
              <GhostButton label={`End streaks with ${first}`} icon="close" tone="ember" onPress={() => { social.endBuddy(p.id); setEditing(false); }} />
            </>
          ) : (
            <>
              <T v="bodySm" color={colors.textMuted}>Pick the deeds you’ll keep together. Each gets its own flame that grows on days you both do it, and you’ll get a nudge when {first} has done theirs.</T>
              {picker}
              <GoldButton label={canAddBuddy ? `Start streaks with ${first}` : 'Unlock more buddy streaks'} icon={canAddBuddy ? 'fire' : 'lock'} onPress={start} />
            </>
          )}
        </Card>
      ) : null}
      <BuddySettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />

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

    </Screen>
  );
}
