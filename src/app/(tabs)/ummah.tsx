// Ummah tab · community hub: daily posts, nearby friends and messages (free).
// Full nearby discovery and Suhbah circles are Tariq+.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Switch, TextInput, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { AppHeader, Card, Chip, GhostButton, GoldButton, Icon, IconButton, Inset, Pill, Row, Screen, SectionHeader, T } from '@/components/ui';
import { MOSQUES, useSocial, type PostKind } from '@/data/social';
import { useEntitlement } from '@/premium/EntitlementContext';
import { LockedSection, PremiumBadge } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

type Section = 'feed' | 'nearby' | 'messages';
const SECTIONS: { id: Section; label: string }[] = [
  { id: 'feed', label: 'Daily Posts' },
  { id: 'nearby', label: 'Nearby' },
  { id: 'messages', label: 'Messages' },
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
  const { threads } = useSocial();
  const unread = threads.reduce((a, t) => a + t.unread, 0);

  return (
    <Screen>
      <AppHeader
        subtitle="Ummah · Community"
        left={<Pressable onPress={() => router.navigate('/profile')}><Avatar name="The Traveler" size={40} /></Pressable>}
        right={<IconButton icon="account-group-outline" onPress={() => router.push('/suhbah')} />}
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
                {s.id === 'messages' && unread ? ` (${unread})` : ''}
              </T>
            </Pressable>
          );
        })}
      </Row>

      {section === 'feed' ? <Feed /> : section === 'nearby' ? <Nearby /> : <Messages />}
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
              <Pressable onPress={() => p.authorId !== 'me' && router.push({ pathname: '/chat/[id]', params: { id: p.authorId } })}>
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
  const { people, addFriend } = useSocial();
  const { hasAccess } = useEntitlement();
  const [visible, setVisible] = useState(true);
  const [radiusKm, setRadiusKm] = useState(5);
  const full = hasAccess('nearbyUnlimited');
  const inRange = people.filter((p) => p.distanceKm <= (full ? radiusKm : 100)).sort((a, b) => a.distanceKm - b.distanceKm);
  const shown = full ? inRange : inRange.slice(0, FREE_NEARBY);

  return (
    <>
      <Card variant="raised">
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={10} style={{ flex: 1 }}>
            <Icon name="map-marker-radius-outline" size={24} color={colors.emeraldBright} />
            <View style={{ flex: 1 }}>
              <T v="headlineSm">Visible to nearby Muslims</T>
              <T v="bodySm" color={colors.textMuted}>Only your approximate distance is shared, never your location.</T>
            </View>
          </Row>
          <Switch value={visible} onValueChange={setVisible} trackColor={{ true: colors.emerald, false: '#333' }} />
        </Row>
        {/* TODO: expo-location + backend geo query; keep exact coordinates server-side only. */}
      </Card>

      <SectionHeader title="Masjids near you" />
      {MOSQUES.map((m) => (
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
      ))}

      <SectionHeader
        title="Friends nearby"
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

      {shown.map((p) => (
        <Card key={p.id} style={{ gap: 10 }}>
          <Row gap={12}>
            <View>
              <Avatar name={p.name} size={48} ring={p.isFriend ? colors.emeraldBright : colors.gold} />
              {p.online ? <View style={{ position: 'absolute', right: 0, bottom: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.emeraldBright, borderWidth: 2, borderColor: colors.void }} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.name}</T>
              <T v="bodySm" color={colors.textMuted}>{p.station} · {p.mutual} mutual</T>
              <T v="bodySm" color={colors.gold}>{p.status}</T>
            </View>
            <Pill label={`${p.distanceKm} km`} tone="neutral" icon="map-marker-outline" />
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
      ))}

      {!full ? (
        <LockedSection
          feature="nearbyUnlimited"
          title={`${Math.max(0, inRange.length - FREE_NEARBY)} more Muslims nearby`}
          description="See everyone nearby, filter by distance, and find Fajr buddies and study partners."
        >
          {null}
        </LockedSection>
      ) : null}
    </>
  );
}

/* ---------------- Messages ---------------- */

function Messages() {
  const { threads, person, people } = useSocial();
  const friendsWithoutThread = people.filter((p) => p.isFriend && !threads.some((t) => t.personId === p.id));

  return (
    <>
      {threads.map((t) => {
        const p = person(t.personId);
        const last = t.messages[t.messages.length - 1];
        if (!p) return null;
        return (
          <Card key={t.personId} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={p.name} size={48} ring={p.online ? colors.emeraldBright : colors.gold} />
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.name}</T>
                <T v="bodySm" color={colors.textFaint}>{last?.time}</T>
              </Row>
              <T v="bodySm" color={t.unread ? colors.text : colors.textMuted} numberOfLines={1}>
                {last?.from === 'me' ? 'You: ' : ''}{last?.text}
              </T>
            </View>
            {t.unread ? (
              <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                <T v="labelMd" color={colors.onGold}>{t.unread}</T>
              </View>
            ) : null}
          </Card>
        );
      })}

      {friendsWithoutThread.length ? (
        <>
          <SectionHeader title="Start a conversation" />
          <Inset style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {friendsWithoutThread.map((p) => (
              <GhostButton key={p.id} label={p.name.split(' ')[0]} icon="message-plus-outline" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} />
            ))}
          </Inset>
        </>
      ) : null}
    </>
  );
}
