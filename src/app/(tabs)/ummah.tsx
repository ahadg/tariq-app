// Ummah tab · community hub, through the Tariq server: daily posts (reactions,
// comments, posting) and finding members (search by name, suggested
// companions from your city or country, members nearby, salam requests).
// Messages has its own tab. The server keeps all of this to Tariq+ members.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Avatar, MyAvatar } from '@/components/Avatar';
import { Flame } from '@/components/Streaks';
import { AppHeader, Card, Chip, GhostButton, GoldButton, Icon, IconButton, Pill, Row, Screen, SectionHeader, T } from '@/components/ui';
import { INTERESTS, MOSQUES, useSocial } from '@/data/social';
import { useMyStreaks } from '@/data/useMyStreaks';
import { openPaywall } from '@/premium/PremiumGate';
import { useAccount } from '@/server/account';
import {
  errText,
  nearbyPeople,
  needsPlus,
  placeOf,
  publishProfile,
  searchPeople,
  shareLocation,
  suggestedPeople,
  useFriendRequests,
  type Scope,
  type ServerPerson,
} from '@/server/people';
import { ago, usePosts, type PostKind, type ReactionKind, type ServerPost } from '@/server/posts';
import { colors, fonts, radius, space } from '@/theme/tokens';

type Section = 'feed' | 'nearby';
const SECTIONS: { id: Section; label: string }[] = [
  { id: 'feed', label: 'Daily Posts' },
  { id: 'nearby', label: 'Find Members' },
];

const KINDS: { id: PostKind; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'reflection', label: 'Reflection', icon: 'book-open-variant' },
  { id: 'dua', label: 'Du’a request', icon: 'hands-pray' },
  { id: 'milestone', label: 'Milestone', icon: 'trophy-outline' },
];

const REACTIONS: { id: ReactionKind; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'ameen', label: 'Ameen', icon: 'hands-pray' },
  { id: 'jazak', label: 'JazakAllah', icon: 'heart-outline' },
  { id: 'mashallah', label: 'MashaAllah', icon: 'star-four-points-outline' },
];

const openMember = (id: string) => router.push({ pathname: '/member/[id]', params: { id } });
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

/** Your discovery choices, kept on the phone and sent to the server. */
const useDiscovery = create<{ visible: boolean; interests: string[]; set: (p: Partial<{ visible: boolean; interests: string[] }>) => void }>()(
  persist((set) => ({ visible: true, interests: [], set: (p) => set(p) }), {
    name: 'tariq.discovery.v1',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ visible, interests }) => ({ visible, interests }),
  }),
);

/** Shown when the server says this needs Tariq+. */
function PlusWall({ what }: { what: string }) {
  return (
    <Card variant="gold" style={{ alignItems: 'center', gap: space.md, paddingVertical: space.lg }}>
      <Icon name="lock-outline" size={28} color={colors.gold} />
      <T v="headlineSm" style={{ textAlign: 'center' }}>{what} is part of Tariq+</T>
      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Join Tariq+ to share with the Ummah, find companions near you and message friends.</T>
      <GoldButton label="See Tariq+" icon="star-four-points" onPress={() => openPaywall('nearbyUnlimited')} />
    </Card>
  );
}

export default function Ummah() {
  const params = useLocalSearchParams<{ section?: Section }>();
  const [section, setSection] = useState<Section>(params.section ?? 'feed');
  const name = useAccount((a) => a.name) ?? 'You';
  useEffect(() => {
    if (params.section) setSection(params.section);
  }, [params.section]);

  return (
    <Screen>
      <AppHeader
        subtitle="Ummah"
        left={<Pressable onPress={() => router.navigate('/profile')}><MyAvatar size={40} fallbackName={name} /></Pressable>}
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

      {section === 'feed' ? <Feed /> : <Members />}
    </Screen>
  );
}

/* ---------------- Daily posts ---------------- */

function Feed() {
  const { scope, posts, loading, error, setScope, load, create } = usePosts();
  const [kind, setKind] = useState<PostKind>('reflection');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useFocusEffect(useCallback(() => void load(), [load]));
  const postedToday = posts.some((p) => p.mine && isToday(p.createdAt));

  if (needsPlus(error)) return <PlusWall what="Daily posts" />;

  const share = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      await create(kind, text.trim());
      setText('');
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy(false);
    }
  };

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
              maxLength={1000}
              placeholder={kind === 'dua' ? 'What should the Ummah make du’a for?' : kind === 'milestone' ? 'Share a milestone (no showing off, just gratitude)…' : 'An ayah, hadith or thought that moved you today…'}
              placeholderTextColor={colors.textFaint}
              style={{ minHeight: 80, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.recessed, color: colors.text, fontFamily: fonts.regular, fontSize: 15, textAlignVertical: 'top' }}
            />
            {msg ? <T v="bodySm" color={colors.ember}>{msg}</T> : null}
            <GoldButton label={busy ? 'Sharing…' : 'Share with the Ummah'} icon="send" onPress={share} disabled={busy || !text.trim()} />
          </>
        )}
      </Card>

      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={6}>
          <Chip label="Ummah" active={scope === 'ummah'} onPress={() => setScope('ummah')} />
          <Chip label="Friends" active={scope === 'friends'} onPress={() => setScope('friends')} />
        </Row>
        {loading ? <ActivityIndicator color={colors.gold} /> : <IconButton icon="refresh" label="Refresh" color={colors.textMuted} onPress={load} />}
      </Row>

      {error && !loading ? <T v="bodySm" color={colors.ember}>{errText(error)}</T> : null}
      {!posts.length && !loading && !error ? (
        <T v="bodySm" color={colors.textMuted}>{scope === 'friends' ? 'No posts from your friends yet.' : 'No posts yet. Be the first to share today’s light.'}</T>
      ) : null}
      {posts.map((p) => (
        <PostCard key={p.id} p={p} />
      ))}
    </>
  );
}

function PostCard({ p }: { p: ServerPost }) {
  const { react, remove } = usePosts();
  const [open, setOpen] = useState(false);
  const k = KINDS.find((x) => x.id === p.kind) ?? KINDS[0];
  const del = () =>
    Alert.alert('Delete this post?', 'It will be removed for everyone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove(p.id).catch((e) => Alert.alert('Could not delete', errText(e))) },
    ]);
  return (
    <Card variant={p.kind === 'dua' ? 'emerald' : 'raised'}>
      <Row gap={10}>
        <Pressable onPress={() => openMember(p.mine ? 'me' : p.author.id)}>
          <Avatar name={p.author.name} id={p.author.id} uri={p.author.avatarUrl} size={40} ring={p.mine ? colors.emeraldBright : colors.gold} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.mine ? 'You' : p.author.name}</T>
          <T v="bodySm" color={colors.textMuted}>{ago(p.createdAt)}{ago(p.createdAt) === 'now' ? '' : ' ago'}</T>
        </View>
        <Pill label={k.label} tone={p.kind === 'dua' ? 'emerald' : p.kind === 'milestone' ? 'gold' : 'neutral'} icon={k.icon} />
        {p.mine ? <IconButton icon="trash-can-outline" label="Delete post" color={colors.textFaint} onPress={del} /> : null}
      </Row>
      <T v="bodyMd">{p.text}</T>
      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        {REACTIONS.map((r) => {
          const on = p.myReactions.includes(r.id);
          return (
            <GhostButton
              key={r.id}
              label={`${r.label} ${p.reactions[r.id] ?? 0}`}
              icon={on && r.id === 'jazak' ? 'heart' : r.icon}
              tone={on ? (r.id === 'ameen' ? 'emerald' : 'gold') : 'neutral'}
              onPress={() => react(p.id, r.id).catch((e) => Alert.alert('Could not react', errText(e)))}
            />
          );
        })}
      </Row>
      <Pressable accessibilityRole="button" onPress={() => setOpen((o) => !o)}>
        <T v="bodySm" color={open ? colors.gold : colors.textMuted}>
          {p.comments ? `${p.comments} comment${p.comments === 1 ? '' : 's'}` : 'Comment'} {open ? '▴' : '▾'}
        </T>
      </Pressable>
      {open ? <Comments postId={p.id} postMine={p.mine} /> : null}
    </Card>
  );
}

function Comments({ postId, postMine }: { postId: string; postMine: boolean }) {
  const { comments, loadComments, comment, removeComment } = usePosts();
  const list = comments[postId];
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    loadComments(postId).catch((e) => setErr(errText(e)));
  }, [postId, loadComments]);
  const send = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      await comment(postId, text.trim());
      setText('');
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 8, paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.glassStroke }}>
      {!list ? <ActivityIndicator color={colors.gold} /> : null}
      {list?.map((c) => (
        <Row key={c.id} gap={8} style={{ alignItems: 'flex-start' }}>
          <Pressable onPress={() => openMember(c.mine ? 'me' : c.author.id)}>
            <Avatar name={c.author.name} id={c.author.id} uri={c.author.avatarUrl} size={28} />
          </Pressable>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="labelMd">{c.mine ? 'You' : c.author.name} <T v="bodySm" color={colors.textFaint}>· {ago(c.createdAt)}</T></T>
            <T v="bodySm">{c.text}</T>
          </View>
          {c.mine || postMine ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Delete comment" hitSlop={8} onPress={() => removeComment(postId, c.id).catch((e) => setErr(errText(e)))}>
              <Icon name="close" size={16} color={colors.textFaint} />
            </Pressable>
          ) : null}
        </Row>
      ))}
      <Row gap={8}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write a kind word…"
          placeholderTextColor={colors.textFaint}
          maxLength={500}
          onSubmitEditing={send}
          style={{ flex: 1, height: 40, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.recessed, color: colors.text, fontFamily: fonts.regular }}
        />
        <IconButton icon={busy ? 'dots-horizontal' : 'send'} label="Send comment" color={colors.gold} onPress={send} />
      </Row>
      {err ? <T v="bodySm" color={colors.ember}>{err}</T> : null}
    </View>
  );
}

/* ---------------- Finding members ---------------- */

/** Sends your share switches, shared stats and interests to the server. */
function usePublishProfile() {
  const { myShares } = useSocial();
  const { streaks } = useMyStreaks();
  const interests = useDiscovery((d) => d.interests);
  const days = (id: string) => streaks.find((s) => s.id === id)?.days ?? 0;
  const key = JSON.stringify([myShares, interests, streaks.map((s) => s.days)]);
  useEffect(() => {
    publishProfile({
      shares: myShares,
      interests,
      stats: { tahajjudStreak: days('tahajjud'), tasbihStreak: days('tasbih'), quranStreak: days('quran') },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

function SalamButton({ p, compact }: { p: ServerPerson; compact?: boolean }) {
  const { salam, accept } = useFriendRequests();
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'friends'>(p.isFriend ? 'friends' : p.request?.direction === 'sent' ? 'sent' : 'idle');
  if (state === 'friends') return <Pill label="Friend" tone="emerald" icon="check" />;
  if (state === 'sent') return <Pill label="Salam sent" tone="gold" icon="check" />;
  const go = async () => {
    setState('busy');
    try {
      if (p.request?.direction === 'received') {
        await accept(p.request.id);
        setState('friends');
      } else setState(await salam(p.id));
    } catch (e) {
      setState('idle');
      Alert.alert('Could not send salam', errText(e));
    }
  };
  const label = state === 'busy' ? '…' : p.request?.direction === 'received' ? 'Accept salam' : compact ? 'Salam' : 'Send Salam';
  return <GhostButton label={label} icon="hand-wave-outline" tone="gold" onPress={go} style={compact ? undefined : { flex: 1 }} />;
}

function PersonCard({ p }: { p: ServerPerson }) {
  const place = placeOf(p);
  return (
    <Card onPress={() => openMember(p.id)} style={{ gap: 10 }}>
      <Row gap={12}>
        <View>
          <Avatar name={p.name} id={p.id} uri={p.avatarUrl} size={48} ring={p.isFriend ? colors.emeraldBright : colors.gold} />
          {p.online ? <View style={{ position: 'absolute', right: 0, bottom: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.emeraldBright, borderWidth: 2, borderColor: colors.void }} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{p.name}</T>
          <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{[place, p.status].filter(Boolean).join(' · ') || 'Tariq member'}</T>
          {p.interests.length ? <T v="labelMd" color={colors.textFaint} numberOfLines={1}>{p.interests.slice(0, 3).join(' · ')}</T> : null}
        </View>
        {p.distanceKm != null ? <Pill label={`${p.distanceKm} km`} tone="neutral" icon="map-marker-outline" /> : null}
      </Row>
      <Row gap={8}>
        <SalamButton p={p} />
        {p.isFriend ? <GhostButton label="Message" icon="message-text-outline" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} style={{ flex: 1 }} /> : null}
      </Row>
    </Card>
  );
}

function Members() {
  const discovery = useDiscovery();
  const { myShares } = useSocial();
  const requests = useFriendRequests();
  const [plusNeeded, setPlusNeeded] = useState(false);
  const [place, setPlace] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [interest, setInterest] = useState<string | null>(null);
  const [editInterests, setEditInterests] = useState(false);

  // Search runs only on the search button or the keyboard's search key.
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ServerPerson[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState<string | null>(null);

  const [scope, setScope] = useState<Scope>('city');
  const [suggested, setSuggested] = useState<ServerPerson[]>([]);
  const [suggestNeedsLoc, setSuggestNeedsLoc] = useState(false);
  const [radiusKm, setRadiusKm] = useState(10);
  const [nearby, setNearby] = useState<ServerPerson[]>([]);
  const [nearbyNeedsLoc, setNearbyNeedsLoc] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showMasjids, setShowMasjids] = useState(false);
  const located = useRef(false);

  usePublishProfile();

  const [listErr, setListErr] = useState<string | null>(null);

  const locate = useCallback(async () => {
    setLocating(true);
    try {
      setPlace(await shareLocation(discovery.visible, myShares.distance !== false));
    } catch (e) {
      if (needsPlus(e)) setPlusNeeded(true);
    } finally {
      setLocating(false);
    }
  }, [discovery.visible, myShares.distance]);

  const loadLists = useCallback(async () => {
    setLoading(true);
    try {
      const [s, n] = await Promise.all([suggestedPeople(scope, interest), nearbyPeople(radiusKm, interest)]);
      setSuggested(s.people);
      setSuggestNeedsLoc(s.needsLocation);
      setNearby(n.people);
      setNearbyNeedsLoc(n.needsLocation);
      setListErr(null);
    } catch (e) {
      if (needsPlus(e)) setPlusNeeded(true);
      else setListErr(errText(e));
    } finally {
      setLoading(false);
    }
  }, [scope, interest, radiusKm]);

  // Once per visit: tell the server where you are, then load the lists.
  useFocusEffect(
    useCallback(() => {
      if (!located.current) {
        located.current = true;
        locate().then(loadLists);
      } else loadLists();
      requests.load();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  useEffect(() => {
    if (located.current) loadLists();
  }, [loadLists]);

  const search = async () => {
    const q = query.trim();
    if (q.length < 2) return setSearchErr('Type at least 2 letters of a name.');
    setSearching(true);
    setSearchErr(null);
    try {
      setResults(await searchPeople(q));
    } catch (e) {
      if (needsPlus(e)) setPlusNeeded(true);
      else setSearchErr(errText(e));
    } finally {
      setSearching(false);
    }
  };
  const clearSearch = () => {
    setQuery('');
    setResults(null);
    setSearchErr(null);
  };

  const toggleVisible = async () => {
    const visible = !discovery.visible;
    discovery.set({ visible });
    setLocating(true);
    try {
      setPlace(await shareLocation(visible, myShares.distance !== false));
    } catch (e) {
      Alert.alert('Could not update', errText(e));
    } finally {
      setLocating(false);
    }
  };
  const toggleMyInterest = (i: string) =>
    discovery.set({ interests: discovery.interests.includes(i) ? discovery.interests.filter((x) => x !== i) : [...discovery.interests, i].slice(0, 10) });

  if (plusNeeded) return <PlusWall what="Finding members" />;

  return (
    <>
      <Row gap={8}>
        <Row gap={8} style={{ flex: 1, backgroundColor: colors.recessed, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStroke, paddingLeft: 14, paddingRight: 4 }}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            returnKeyType="search"
            autoCorrect={false}
            placeholder="Find members by full name"
            placeholderTextColor={colors.textFaint}
            style={{ flex: 1, height: 42, color: colors.text, fontFamily: fonts.regular }}
          />
          {results || query ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8} onPress={clearSearch}>
              <Icon name="close" size={18} color={colors.textFaint} />
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Search" onPress={search} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gold }}>
            {searching ? <ActivityIndicator size="small" color={colors.onGold} /> : <Icon name="magnify" size={18} color={colors.onGold} />}
          </Pressable>
        </Row>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: discovery.visible }} accessibilityLabel="Visible to other members" onPress={toggleVisible} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: discovery.visible ? colors.emeraldSoft : colors.glass1, borderWidth: 1, borderColor: discovery.visible ? colors.emeraldStroke : colors.glassStroke }}>
          <Icon name={discovery.visible ? 'eye-outline' : 'eye-off-outline'} size={18} color={discovery.visible ? colors.emeraldBright : colors.textFaint} />
        </Pressable>
      </Row>
      <T v="bodySm" color={colors.textFaint}>
        {locating ? 'Finding your area…' : discovery.visible ? `You’re visible to members${place ? ` in ${place}` : ''} (rough distance only).` : 'You’re hidden from search, suggestions and nearby.'}
      </T>
      {searchErr ? <T v="bodySm" color={colors.ember}>{searchErr}</T> : null}

      {results ? (
        <>
          <SectionHeader title={`${results.length} member${results.length === 1 ? '' : 's'} found`} subtitle={`for “${query.trim()}”`} />
          {!results.length ? <T v="bodySm" color={colors.textMuted}>No one by that name. Check the spelling, or try their first name.</T> : null}
          {results.map((p) => (
            <PersonCard key={p.id} p={p} />
          ))}
        </>
      ) : (
        <>
          {requests.received.length ? (
            <>
              <SectionHeader title="Salam requests" subtitle={`${requests.received.length} waiting`} />
              {requests.received.map((r) => (
                <Card key={r.id} onPress={() => openMember(r.person.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={r.person.name} id={r.person.id} uri={r.person.avatarUrl} size={44} />
                  <View style={{ flex: 1 }}>
                    <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{r.person.name}</T>
                    <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{placeOf(r.person) || 'Sent you salam'}</T>
                  </View>
                  <GhostButton label="Accept" icon="check" tone="emerald" onPress={() => requests.accept(r.id).then(loadLists).catch((e) => Alert.alert('Could not accept', errText(e)))} />
                  <IconButton icon="close" label="Decline" color={colors.textFaint} onPress={() => requests.remove(r.id).catch(() => {})} />
                </Card>
              ))}
            </>
          ) : null}

          <Row style={{ justifyContent: 'space-between' }}>
            <T v="labelMd" color={colors.textMuted}>Filter by interest</T>
            <Pressable accessibilityRole="button" onPress={() => setEditInterests((v) => !v)}>
              <T v="labelMd" color={colors.gold}>{editInterests ? 'Done' : 'My interests'}</T>
            </Pressable>
          </Row>
          {editInterests ? (
            <Card style={{ gap: 8 }}>
              <T v="bodySm" color={colors.textMuted}>Pick what you’re looking for. Others can find you by these.</T>
              <Row gap={6} style={{ flexWrap: 'wrap' }}>
                {INTERESTS.map((i) => (
                  <Chip key={i} label={i} active={discovery.interests.includes(i)} onPress={() => toggleMyInterest(i)} />
                ))}
              </Row>
            </Card>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            <Chip label="All" active={!interest} onPress={() => setInterest(null)} />
            {INTERESTS.map((i) => (
              <Chip key={i} label={i} active={interest === i} onPress={() => setInterest(interest === i ? null : i)} />
            ))}
          </ScrollView>

          {listErr ? <T v="bodySm" color={colors.ember}>{listErr}</T> : null}
          <SectionHeader
            title="Suggested companions"
            subtitle={scope === 'city' ? 'From your city' : scope === 'country' ? 'From your country' : 'From around the world'}
            right={<IconButton icon="shuffle-variant" label="Show others" color={colors.gold} onPress={loadLists} />}
          />
          <Row gap={6}>
            <Chip label="My city" active={scope === 'city'} onPress={() => setScope('city')} />
            <Chip label="My country" active={scope === 'country'} onPress={() => setScope('country')} />
            <Chip label="Everywhere" active={scope === 'everywhere'} onPress={() => setScope('everywhere')} />
          </Row>
          {suggestNeedsLoc ? (
            <LocationHint onPress={() => locate().then(loadLists)} busy={locating} />
          ) : !suggested.length && !loading ? (
            <T v="bodySm" color={colors.textMuted}>No one new {scope === 'city' ? 'in your city' : scope === 'country' ? 'in your country' : ''} yet. Try a wider area.</T>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {suggested.map((p) => (
                <Pressable key={p.id} onPress={() => openMember(p.id)}>
                  <LinearGradient colors={['#2A2140', '#111A2E']} style={{ width: 160, borderRadius: radius.lg, padding: 12, gap: 6, borderWidth: 1, borderColor: colors.goldStroke, alignItems: 'center' }}>
                    <Avatar name={p.name} id={p.id} uri={p.avatarUrl} size={52} ring={p.online ? colors.emeraldBright : colors.gold} />
                    <T v="bodyMd" style={{ fontFamily: fonts.semibold, textAlign: 'center' }} numberOfLines={1}>{p.name}</T>
                    <T v="labelMd" color={colors.textMuted} numberOfLines={1}>{placeOf(p) || p.interests[0] || 'Tariq member'}</T>
                    {p.shares.tahajjud && p.stats.tahajjudStreak ? (
                      <Row gap={2}>
                        <Flame size={14} />
                        <T v="labelMd">{p.stats.tahajjudStreak} nights</T>
                      </Row>
                    ) : null}
                    <SalamButton p={p} compact />
                  </LinearGradient>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <SectionHeader title="Members nearby" subtitle={`${nearby.filter((p) => p.online).length} online now`} right={loading ? <ActivityIndicator color={colors.gold} /> : undefined} />
          <Row gap={6}>
            {[1, 5, 10, 25].map((r) => (
              <Chip key={r} label={`${r} km`} active={radiusKm === r} onPress={() => setRadiusKm(r)} />
            ))}
          </Row>
          {nearbyNeedsLoc ? (
            <LocationHint onPress={() => locate().then(loadLists)} busy={locating} distance={myShares.distance === false} />
          ) : !nearby.length && !loading ? (
            <T v="bodySm" color={colors.textMuted}>No members within {radiusKm} km yet. Try a bigger distance.</T>
          ) : null}
          {nearby.map((p) => (
            <PersonCard key={p.id} p={p} />
          ))}
        </>
      )}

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

function LocationHint({ onPress, busy, distance }: { onPress: () => void; busy: boolean; distance?: boolean }) {
  return (
    <Card style={{ gap: 8 }}>
      <Row gap={8}>
        <Icon name="map-marker-question-outline" size={20} color={colors.gold} />
        <T v="bodyMd" style={{ flex: 1, fontFamily: fonts.semibold }}>Where are you?</T>
      </Row>
      <T v="bodySm" color={colors.textMuted}>
        {distance
          ? 'You’ve turned off “Approximate distance” in What I share on the Me tab, so nearby members can’t be shown.'
          : 'Allow location so we can show members from your city and nearby. Only your city and a rough distance are ever shared.'}
      </T>
      {!distance ? <GhostButton label={busy ? 'Finding…' : 'Use my location'} icon="crosshairs-gps" tone="gold" onPress={onPress} /> : null}
    </Card>
  );
}
