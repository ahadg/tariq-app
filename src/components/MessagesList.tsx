// Conversation list used by the Messages tab.
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { colors, fonts, radius } from '@/theme/tokens';
import { buddySummary, useSocial } from '@/data/social';
import { useAccount } from '@/server/account';
import { useServerBuddies } from '@/server/buddies';
import { useChat } from '@/server/chat';
import { useFriendRequests } from '@/server/people';
import { Avatar } from './Avatar';
import { BuddyStreakPill, Flame } from './Streaks';
import { Card, GhostButton, Icon, Inset, Row, SectionHeader, T } from './ui';
import { fmtDate } from '@/lib/timeFormat';

/** Snap-style row of buddy streaks at the top of Messages. */
function BuddyStrip() {
  const { buddies, person } = useSocial();
  // Signed in, the strip shows real friends from the server instead of the sample.
  const live = !!useAccount((a) => a.userId);
  const server = useServerBuddies((x) => x.buddies);
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={6}>
          <Flame size={18} />
          <T v="headlineSm">Buddy streaks</T>
        </Row>
        <Pressable accessibilityRole="link" onPress={() => router.push('/buddies')}>
          <T v="labelMd" color={colors.gold}>{live ? 'Manage' : 'Sign in for real friends'}</T>
        </Pressable>
      </Row>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
        {live
          ? server.map((b) => {
              const days = Math.max(0, ...b.deeds.map((d) => d.current));
              const warn = days > 0 && b.deeds.some((d) => d.current > 0 && !d.meToday);
              return (
                <Pressable key={b.id} onPress={() => router.push('/buddies')} style={{ alignItems: 'center', gap: 4, width: 70 }}>
                  <View style={{ padding: 3, borderRadius: 40, borderWidth: 2, borderColor: warn ? colors.ember : '#FB923C', borderStyle: warn ? 'dashed' : 'solid' }}>
                    <Avatar name={b.friend.name} id={b.friend.id} uri={b.friend.avatarUrl} size={54} ring={colors.gold} />
                  </View>
                  <BuddyStreakPill days={days} warn={warn} />
                  <T v="labelMd" numberOfLines={1}>{b.friend.name.split(' ')[0]}</T>
                </Pressable>
              );
            })
          : buddies.map((b) => {
          const p = person(b.personId);
          if (!p) return null;
          const sum = buddySummary(b);
          const sent = !sum.warn;
          return (
            <Pressable key={b.personId} onPress={() => router.push({ pathname: '/member/[id]', params: { id: p.id } })} style={{ alignItems: 'center', gap: 4, width: 70 }}>
              <View style={{ padding: 3, borderRadius: 40, borderWidth: 2, borderColor: sent ? '#FB923C' : colors.ember, borderStyle: sent ? 'solid' : 'dashed' }}>
                <Avatar name={p.name} id={p.id} size={54} ring={colors.gold} />
              </View>
              <BuddyStreakPill days={sum.days} warn={!sent} />
              <T v="labelMd" numberOfLines={1}>{p.name.split(' ')[0]}</T>
            </Pressable>
          );
        })}
        <Pressable onPress={() => (live ? router.push('/buddies') : router.navigate({ pathname: '/ummah', params: { section: 'nearby' } }))} style={{ alignItems: 'center', gap: 4, width: 70 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.goldStroke, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="plus" size={24} color={colors.gold} />
          </View>
          <T v="labelMd" color={colors.gold}>New</T>
        </Pressable>
      </ScrollView>
      <View style={{ height: 1, backgroundColor: colors.glassStroke, marginTop: 4, borderRadius: radius.full }} />
    </View>
  );
}

const timeLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today ? fmtDate(d) : d.toLocaleDateString([], { weekday: 'short' });
};

/** Signed in: real chats from the server, plus friends you haven't messaged yet. */
/** Salam requests you received, with Accept and Decline. */
function SalamRequests() {
  const { received, accept, remove } = useFriendRequests();
  const streakAsks = useServerBuddies((b) => b.requests.received);
  if (!received.length && !streakAsks.length) return null;
  const fail = (e: unknown) => Alert.alert('Something went wrong', e instanceof Error ? e.message : String(e));
  return (
    <>
      {streakAsks.length ? (
        <Card variant="gold" onPress={() => router.push('/buddies')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Flame size={22} />
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>
              {streakAsks.length === 1 ? `${streakAsks[0].person.name.split(' ')[0]} wants to keep a streak with you` : `${streakAsks.length} streak requests`}
            </T>
            <T v="bodySm" color={colors.textMuted}>Tap to see the deeds and accept</T>
          </View>
          <Icon name="chevron-right" size={20} color={colors.gold} />
        </Card>
      ) : null}
      {received.length ? <SectionHeader title="Salam requests" subtitle={`${received.length} waiting`} /> : null}
      {received.map((r) => (
        <Card key={r.id} onPress={() => router.push({ pathname: '/member/[id]', params: { id: r.person.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={r.person.name} id={r.person.id} uri={r.person.avatarUrl} size={44} />
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{r.person.name}</T>
            <T v="bodySm" color={colors.textMuted} numberOfLines={1}>Sent you salam 👋</T>
          </View>
          <GhostButton
            label="Accept"
            icon="check"
            tone="emerald"
            onPress={() =>
              accept(r.id)
                .then(() => {
                  useServerBuddies.getState().refresh();
                  useChat.getState().loadChats();
                })
                .catch(fail)
            }
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Decline" hitSlop={8} onPress={() => remove(r.id).catch(fail)}>
            <Icon name="close" size={20} color={colors.textFaint} />
          </Pressable>
        </Card>
      ))}
    </>
  );
}

function LiveChats() {
  const { chats, error } = useChat();
  const friends = useServerBuddies((x) => x.buddies);
  // New friends (an accepted salam) show up each time Messages opens.
  useFocusEffect(
    useCallback(() => {
      useServerBuddies.getState().refresh();
      useFriendRequests.getState().load(); // salam requests waiting for you
      useServerBuddies.getState().loadRequests(); // streak requests too
    }, []),
  );
  const without = friends.filter((b) => !chats.some((c) => c.friend.id === b.friend.id && c.lastMessage));
  const open = (id: string) => router.push({ pathname: '/chat/[id]', params: { id } });
  return (
    <>
      {error ? <T v="bodySm" color={colors.ember}>{error}</T> : null}
      {chats
        .filter((c) => c.lastMessage)
        .map((c) => (
          <Card key={c.friend.id} onPress={() => open(c.friend.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={c.friend.name} id={c.friend.id} uri={c.friend.avatarUrl} size={48} ring={c.friend.online ? colors.emeraldBright : colors.gold} />
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="bodyMd" style={{ fontFamily: fonts.semibold, flex: 1 }} numberOfLines={1}>{c.friend.name}</T>
                <T v="bodySm" color={colors.textFaint}>{c.lastMessage ? timeLabel(c.lastMessage.createdAt) : ''}</T>
              </Row>
              <T v="bodySm" color={c.unread ? colors.text : colors.textMuted} numberOfLines={1}>
                {c.lastMessage?.from === 'me' ? 'You: ' : ''}{c.lastMessage?.text}
              </T>
            </View>
            {c.unread ? (
              <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                <T v="labelMd" color={colors.onGold}>{c.unread}</T>
              </View>
            ) : null}
          </Card>
        ))}
      {without.length ? (
        <>
          <SectionHeader title="Start a conversation" />
          <Inset style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {without.map((b) => (
              <GhostButton key={b.id} label={b.friend.name.split(' ')[0]} icon="message-outline" onPress={() => open(b.friend.id)} />
            ))}
          </Inset>
        </>
      ) : null}
      {!chats.length && !friends.length && !error ? (
        <T v="bodySm" color={colors.textMuted}>No chats yet. Find people in Ummah › Find Members and send salam; once they accept, you can message them here.</T>
      ) : null}
    </>
  );
}

export function MessagesList() {
  const { threads, person, people, buddyFor } = useSocial();
  const live = !!useAccount((a) => a.userId); // signed in: sample buddy pills are hidden
  if (live)
    return (
      <>
        <BuddyStrip />
        <SalamRequests />
        <LiveChats />
      </>
    );
  const friendsWithoutThread = people.filter((p) => p.isFriend && !threads.some((t) => t.personId === p.id));

  return (
    <>
      <BuddyStrip />
      {threads.map((t) => {
        const p = person(t.personId);
        const last = t.messages[t.messages.length - 1];
        if (!p) return null;
        return (
          <Card key={t.personId} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={p.name} id={p.id} size={48} ring={p.online ? colors.emeraldBright : colors.gold} />
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row gap={6} style={{ flex: 1 }}>
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{p.name}</T>
                  {!live && buddyFor(p.id) ? <BuddyStreakPill days={buddySummary(buddyFor(p.id)!).days} warn={buddySummary(buddyFor(p.id)!).warn} /> : null}
                </Row>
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
