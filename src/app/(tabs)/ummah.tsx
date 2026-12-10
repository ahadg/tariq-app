// Ummah tab · community hub: daily posts and nearby friends (free). Messages has its own tab.
// Full nearby discovery and Suhbah circles are Tariq+.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { BuddyStreakPill, Flame } from '@/components/Streaks';
import { Avatar } from '@/components/Avatar';
import { AppHeader, Card, Chip, GhostButton, GoldButton, Icon, IconButton, Pill, Row, Screen, SectionHeader, T } from '@/components/ui';
import { INTERESTS, MOSQUES, buddySummary, useSocial, type PostKind } from '@/data/social';
import { useEntitlement } from '@/premium/entitlement';
import { LockedSection, PremiumBadge } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

type Section = 'feed' | 'nearby';
const SECTIONS: { id: Section; label: string }[] = [
  { id: 'feed', label: 'Daily Posts' },
  { id: 'nearby', label: 'Find Members' },
];

/** How many nearby people are visible on the free tier. */
const FREE_NEARBY = 3;

const KINDS: { id: PostKind; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'reflection', label: 'Reflection', icon: 'book-open-variant' },
  { id: 'dua', label: 'Du’a request', icon: 'hands-pray' },
  { id: 'milestone', label: 'Milestone', icon: 'trophy-outline' },
];

export default function Ummah() {
  const params = useLocalSearchParams<{ section?: Section }>();
  const [section, setSection] = useState<Section>(params.section ?? 'feed');
  useEffect(() => {
    if (params.section) setSection(params.section);
  }, [params.section]);

  return (
    <Screen>
      <AppHeader
        subtitle="Ummah"
        left={<Pressable onPress={() => router.navigate('/profile')}><Avatar name="The Traveler" size={40} /></Pressable>}
        right={<IconButton icon="message-text-outline" onPress={() => router.navigate('/messages')} />}
      />

      <Row gap={6} style={{ backgroundColor: colors.glass1, borderRadius: radius.full, padding: 4, borderWidth: 1, borderColor: colors.glassStroke }}>
        {SECTIONS.map((s) => {
          const active = s.id === section;
          return (
            <Pressable
              key={s.id}
              onPress={() => setSection(s.id)}
              style={{ flex: 1, paddingVertical: 10, borderRadius: radius.full, alignItems: 'center', backgroundColor: active ? colors.gold : 'transparent' }}
            >
              <T v="labelMd" color={active ? colors.onGold : colors.textMuted}>
                {s.label}
              </T>
            </Pressable>
          );
        })}
      </Row>

      {section === 'feed' ? <Feed /> : <Nearby />}
    </Screen>
  );
}

/* ---------------- Daily posts ---------------- */

function Feed() {
  const { posts, addPost, react, postedToday } = useSocial();
  const [kind, setKind] = useState<PostKind>('reflection');
  const [text, setText] = useState('');

  return (
    <>
      <Card variant="gold" style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="headlineSm">Today’s light</T>
          {postedToday ? <Pill label="Shared today" tone="emerald" icon="check" /> : <Pill label="1 post a day" tone="gold" />}
        </Row>
        {postedToday ? (
          <T v="bodySm" color={colors.textMuted}>JazakAllahu khayran for sharing. Come back tomorrow for your next daily post.</T>
        ) : (
          <>
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              {KINDS.map((k) => (
                <Chip key={k.id} label={k.label} active={kind === k.id} onPress={() => setKind(k.id)} />
              ))}
            </Row>
            <TextInput
              value={text}
              onChangeText={setText}
              multiline
              placeholder={kind === 'dua' ? 'What should the Ummah make du’a for?' : kind === 'milestone' ? 'Share a milestone (no showing off, just gratitude)…' : 'An ayah, hadith or thought that moved you today…'}
              placeholderTextColor={colors.textFaint}
              style={{ minHeight: 80, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.recessed, color: colors.text, fontFamily: fonts.regular, fontSize: 15, textAlignVertical: 'top' }}
            />
            <GoldButton
              label="Share with the Ummah"
              icon="send"
              onPress={() => {
                if (!text.trim()) return;
                addPost(kind, text.trim());
                setText('');
              }}
            />
          </>
        )}
      </Card>

      {posts.map((p) => {
        const k = KINDS.find((x) => x.id === p.kind)!;
        return (
          <Card key={p.id} variant={p.kind === 'dua' ? 'emerald' : 'raised'}>
            <Row gap={10}>
              <Pressable onPress={() => router.push({ pathname: '/member/[id]', params: { id: p.authorId } })}>
                <Avatar name={p.author} size={40} ring={p.mine ? colors.emeraldBright : colors.gold} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.author}</T>
                <T v="bodySm" color={colors.textMuted}>{p.time} ago</T>
              </View>
              <Pill label={k.label} tone={p.kind === 'dua' ? 'emerald' : p.kind === 'milestone' ? 'gold' : 'neutral'} icon={k.icon} />
            </Row>
            <T v="bodyMd">{p.text}</T>
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              <GhostButton label={`Ameen ${p.reactions.ameen}`} icon="hands-pray" tone={p.kind === 'dua' ? 'emerald' : 'neutral'} onPress={() => react(p.id, 'ameen')} />
              <GhostButton label={`JazakAllah ${p.reactions.jazak}`} icon="heart-outline" onPress={() => react(p.id, 'jazak')} />
              <GhostButton label={`MashaAllah ${p.reactions.mashallah}`} icon="star-four-points-outline" onPress={() => react(p.id, 'mashallah')} />
            </Row>
            <T v="bodySm" color={colors.textMuted}>{p.comments} comments</T>
          </Card>
        );
      })}
    </>
  );
}

/* ---------------- Nearby friends ---------------- */

function Nearby() {
  const { people, addFriend, buddyFor } = useSocial();
  const { hasAccess } = useEntitlement();
  const [visible, setVisible] = useState(true);
  const [radiusKm, setRadiusKm] = useState(5);
  const [query, setQuery] = useState('');
  const [interest, setInterest] = useState<string | null>(null);
  const [showMasjids, setShowMasjids] = useState(false);
  const full = hasAccess('nearbyUnlimited');

  const q = query.trim().toLowerCase();
  const matches = people
    .filter((p) => p.distanceKm <= (full ? radiusKm : 100))
    .filter((p) => !interest || p.interests.includes(interest))
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.station.toLowerCase().includes(q) || p.interests.some((i) => i.toLowerCase().includes(q)))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  const shown = full ? matches : matches.slice(0, FREE_NEARBY);
  // Suggested: not yet friends, sorted by shared interests with you, then streak.
  const mine = ['Tahajjud', 'Quran', 'Fajr buddy'];
  const suggested = people
    .filter((p) => !p.isFriend)
    .map((p) => ({ p, score: p.interests.filter((i) => mine.includes(i)).length * 100 + p.stats.prayerStreak }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.p);
  const openMember = (id: string) => router.push({ pathname: '/member/[id]', params: { id } });

  return (
    <>
      <Row gap={8}>
        <Row gap={8} style={{ flex: 1, backgroundColor: colors.recessed, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStroke, paddingHorizontal: 14 }}>
          <Icon name="magnify" size={18} color={colors.textFaint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Find members by name or interest"
            placeholderTextColor={colors.textFaint}
            style={{ flex: 1, height: 42, color: colors.text, fontFamily: fonts.regular }}
          />
        </Row>
        <Pressable onPress={() => setVisible((v) => !v)} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: visible ? colors.emeraldSoft : colors.glass1, borderWidth: 1, borderColor: visible ? colors.emeraldStroke : colors.glassStroke }}>
          <Icon name={visible ? 'eye-outline' : 'eye-off-outline'} size={18} color={visible ? colors.emeraldBright : colors.textFaint} />
        </Pressable>
      </Row>
      <T v="bodySm" color={colors.textFaint}>{visible ? 'You’re visible nearby (approximate distance only).' : 'You’re hidden from nearby search.'}</T>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        <Chip label="All" active={!interest} onPress={() => setInterest(null)} />
        {INTERESTS.map((i) => (
          <Chip key={i} label={i} active={interest === i} onPress={() => setInterest(interest === i ? null : i)} />
        ))}
      </ScrollView>

      {!q && !interest ? (
        <>
          <SectionHeader title="Suggested companions" subtitle="Share your goals · inspiring streaks" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {suggested.map((p) => (
              <Pressable key={p.id} onPress={() => openMember(p.id)}>
                <LinearGradient colors={['#2A2140', '#111A2E']} style={{ width: 150, borderRadius: radius.lg, padding: 12, gap: 6, borderWidth: 1, borderColor: colors.goldStroke, alignItems: 'center' }}>
                  <Avatar name={p.name} size={52} ring={p.online ? colors.emeraldBright : colors.gold} />
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold, textAlign: 'center' }} numberOfLines={1}>{p.name}</T>
                  <T v="labelMd" color={colors.textMuted} numberOfLines={1}>{p.interests[0]}</T>
                  <Row gap={10}>
                    {p.shares.prayer ? (
                      <Row gap={2}>
                        <Flame size={14} />
                        <T v="labelMd">{p.stats.prayerStreak}</T>
                      </Row>
                    ) : null}
                    {p.shares.tahajjud && p.stats.tahajjudStreak ? (
                      <Row gap={2}>
                        <Icon name="moon-waning-crescent" size={13} color="#A78BFA" />
                        <T v="labelMd">{p.stats.tahajjudStreak}</T>
                      </Row>
                    ) : null}
                  </Row>
                  <T v="labelMd" color={colors.gold}>View profile ›</T>
                </LinearGradient>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}

      <SectionHeader
        title={q || interest ? `${matches.length} member${matches.length === 1 ? '' : 's'} found` : 'Members nearby'}
        subtitle={`${people.filter((p) => p.online).length} online now`}
        right={<PremiumBadge feature="nearbyUnlimited" />}
      />
      {full ? (
        <Row gap={6}>
          {[1, 5, 10].map((r) => (
            <Chip key={r} label={`${r} km`} active={radiusKm === r} onPress={() => setRadiusKm(r)} />
          ))}
        </Row>
      ) : null}

      {shown.map((p) => {
        const buddy = buddyFor(p.id);
        return (
          <Card key={p.id} onPress={() => openMember(p.id)} style={{ gap: 10 }}>
            <Row gap={12}>
              <View>
                <Avatar name={p.name} size={48} ring={p.isFriend ? colors.emeraldBright : colors.gold} />
                {p.online ? <View style={{ position: 'absolute', right: 0, bottom: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.emeraldBright, borderWidth: 2, borderColor: colors.void }} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Row gap={6}>
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{p.name}</T>
                  {buddy ? <BuddyStreakPill days={buddySummary(buddy).days} /> : null}
                </Row>
                <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{p.station} · {p.mutual} mutual</T>
                <Row gap={10}>
                  {p.shares.prayer ? (
                    <Row gap={2}>
                      <Flame size={13} />
                      <T v="labelMd" color={colors.textMuted}>{p.stats.prayerStreak}d prayers</T>
                    </Row>
                  ) : null}
                  {p.shares.tasbih ? (
                    <Row gap={2}>
                      <Icon name="fingerprint" size={12} color={colors.emeraldBright} />
                      <T v="labelMd" color={colors.textMuted}>{Math.round(p.stats.tasbihTotal / 1000)}k</T>
                    </Row>
                  ) : null}
                </Row>
              </View>
              {p.shares.distance ? <Pill label={`${p.distanceKm} km`} tone="neutral" icon="map-marker-outline" /> : null}
            </Row>
            <Row gap={8}>
              {p.isFriend ? (
                <Pill label="Friend" tone="emerald" icon="check" />
              ) : (
                <GhostButton label="Send Salam" icon="hand-wave-outline" tone="gold" onPress={() => addFriend(p.id)} style={{ flex: 1 }} />
              )}
              <GhostButton label="Message" icon="message-text-outline" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} style={{ flex: 1 }} />
            </Row>
          </Card>
        );
      })}

      {!full && matches.length > FREE_NEARBY ? (
        <LockedSection
          feature="nearbyUnlimited"
          title={`${matches.length - FREE_NEARBY} more members`}
          description="See everyone nearby, filter by distance, and find Fajr buddies and study partners."
        >
          {null}
        </LockedSection>
      ) : null}

      <Pressable onPress={() => setShowMasjids((v) => !v)}>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
          <Row gap={8}>
            <Icon name="mosque" size={18} color={colors.gold} />
            <T v="headlineSm">Masjids near you</T>
          </Row>
          <Icon name={showMasjids ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
        </Row>
      </Pressable>
      {showMasjids
        ? MOSQUES.map((m) => (
            <Card key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="mosque" size={22} color={colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{m.name}</T>
                <T v="bodySm" color={colors.textMuted}>{m.distanceKm} km · {m.next}</T>
                <T v="bodySm" color={colors.emeraldBright}>{m.attending} friends & neighbours attending</T>
              </View>
              <GhostButton label="Join" tone="emerald" />
            </Card>
          ))
        : null}
    </>
  );
}
