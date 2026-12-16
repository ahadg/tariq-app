// 1:1 chat with a real friend through the server. New messages arrive on the
// chat socket while this screen is open; otherwise as a push.
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChat } from '@/server/chat';
import { useChatSocket } from '@/server/chatSocket';
import { useServerBuddies } from '@/server/buddies';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { Avatar } from './Avatar';
import { openModeration, ReportButton } from './ModerationSheet';
import { Chip, Icon, IconButton, Row, T } from './ui';
import { fmtDate } from '@/lib/timeFormat';

const QUICK = ['As-salamu alaykum 🤍', 'JazakAllahu khayran', 'I’ll make du’a for you 🤲', 'See you at the masjid'];
const clock = (iso: string) => fmtDate(new Date(iso));

export function LiveChat({ friendId }: { friendId: string }) {
  useChatSocket();
  const insets = useSafeAreaInsets();
  const { chats, messages, seenAt, loadMessages, send, markRead, setOpen, error } = useChat();
  const buddy = useServerBuddies((x) => x.buddies.find((b) => b.friend.id === friendId));
  const chat = chats.find((c) => c.friend.id === friendId);
  const name = chat?.friend.name ?? buddy?.friend.name ?? 'Your friend';
  const avatarUrl = chat?.friend.avatarUrl ?? buddy?.friend.avatarUrl ?? null;
  const online = !!chat?.friend.online;
  const list = messages[friendId] ?? [];
  // "Seen" belongs under your own message, so only while yours is the last one.
  const lastMine = list.at(-1)?.from === 'me' ? list.at(-1) : undefined;
  const seen = lastMine && seenAt[friendId] && seenAt[friendId] >= lastMine.createdAt;
  const [draft, setDraft] = useState('');
  const [sendErr, setSendErr] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    setOpen(friendId);
    loadMessages(friendId);
    markRead(friendId);
    return () => setOpen(null);
  }, [friendId]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (text: string) => {
    const t = text.trim();
    if (!t) return;
    setDraft('');
    setSendErr(null);
    try {
      await send(friendId, t);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    } catch (e) {
      setDraft(t);
      setSendErr(e instanceof Error ? e.message : 'Not sent');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.void }} behavior="padding">
      <Row gap={12} style={{ paddingTop: insets.top + 8, paddingHorizontal: space.margin, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.glassStroke, backgroundColor: colors.surface }}>
        <IconButton icon="chevron-left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))} />
        <Avatar name={name} id={friendId} uri={avatarUrl} size={40} ring={online ? colors.emeraldBright : colors.gold} />
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{name}</T>
          <T v="bodySm" color={online ? colors.emeraldBright : colors.textMuted}>{online ? 'Online' : 'Offline'}</T>
        </View>
        <ReportButton target={{ type: 'user', id: friendId, person: { id: friendId, name } }} />
      </Row>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: space.margin, gap: 10 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center', marginBottom: 8 }}>
          Keep it kind and halal. Messages are between the two of you. Hold a message to report it.
        </T>
        {error ? <T v="bodySm" color={colors.ember} style={{ textAlign: 'center' }}>{error}</T> : null}
        {list.map((m) => {
          const mine = m.from === 'me';
          return (
            <Pressable
              key={m.id}
              accessibilityHint={mine ? undefined : 'Hold to report this message'}
              onLongPress={mine ? undefined : () => openModeration({ type: 'message', id: m.id, person: { id: friendId, name } })}
              style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, borderBottomRightRadius: mine ? 4 : radius.lg, borderBottomLeftRadius: mine ? radius.lg : 4, backgroundColor: mine ? colors.gold : colors.glass2, borderWidth: mine ? 0 : 1, borderColor: colors.glassStroke }}>
              <T v="bodyMd" color={mine ? colors.onGold : colors.text}>{m.text}</T>
              <T v="labelXs" color={mine ? 'rgba(7,11,20,0.6)' : colors.textFaint} style={{ alignSelf: 'flex-end', marginTop: 2 }}>{clock(m.createdAt)}</T>
            </Pressable>
          );
        })}
        {seen ? <T v="labelXs" color={colors.textFaint} style={{ alignSelf: 'flex-end' }}>Seen</T> : null}
      </ScrollView>

      <View style={{ paddingHorizontal: space.margin, paddingBottom: insets.bottom + 10, paddingTop: 8, gap: 8, borderTopWidth: 1, borderTopColor: colors.glassStroke, backgroundColor: colors.surface }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {QUICK.map((q) => (
            <Chip key={q} label={q} onPress={() => submit(q)} />
          ))}
        </ScrollView>
        {sendErr ? <T v="bodySm" color={colors.ember}>{sendErr}</T> : null}
        <Row gap={8}>
          <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={() => submit(draft)} placeholder="Write a message…" placeholderTextColor={colors.textFaint} maxLength={2000} style={{ flex: 1, height: 46, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.recessed, color: colors.text, fontFamily: fonts.regular }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={() => submit(draft)} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="send" size={20} color={colors.onGold} />
          </Pressable>
        </Row>
      </View>
    </KeyboardAvoidingView>
  );
}
