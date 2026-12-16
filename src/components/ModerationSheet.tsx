// The Report and Block sheet, for a post, a comment, a chat message or a member.
// Mounted once in the root layout; any screen opens it with openModeration().
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable } from 'react-native';
import { useModeration, type ModerationTarget } from '@/server/moderation';
import { errText } from '@/server/people';
import { colors, radius } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { GhostButton, Icon, type IconName, IconButton, T } from './ui';

export const openModeration = (t: ModerationTarget) => useModeration.getState().open(t);

const REASONS: { id: string; label: string; icon: IconName }[] = [
  { id: 'harassment', label: 'Insults, bullying or threats', icon: 'account-alert-outline' },
  { id: 'hate', label: 'Hate against a person or group', icon: 'hand-back-left-off-outline' },
  { id: 'sexual', label: 'Sexual or indecent content', icon: 'eye-off-outline' },
  { id: 'misinformation', label: 'False or misleading about Islam', icon: 'book-alert-outline' },
  { id: 'spam', label: 'Spam or a scam', icon: 'email-alert-outline' },
  { id: 'self-harm', label: 'Someone may be in danger', icon: 'lifebuoy' },
  { id: 'other', label: 'Something else', icon: 'dots-horizontal' },
];

const WHAT = { user: 'member', post: 'post', comment: 'comment', message: 'message' } as const;

export function ModerationSheet() {
  const { target, close, report, block } = useModeration();
  // Kept while the sheet slides away, so its text doesn't change on the way out.
  const [shown, setShown] = useState<ModerationTarget | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (target) setShown(target);
  }, [target]);
  const t = target ?? shown;
  if (!t) return null;
  const first = t.person.name.split(' ')[0];

  const run = async (fn: () => Promise<void>, done: () => void) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      close();
      // iOS can't show an alert while the sheet is still closing.
      setTimeout(done, 450);
    } catch (e) {
      Alert.alert('That didn’t work', errText(e));
    } finally {
      setBusy(false);
    }
  };
  const doBlock = () =>
    run(
      () => block(t.person.id),
      () => {
        // Their page and chat no longer exist for you.
        if (t.type === 'user' || t.type === 'message') {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }
        Alert.alert(`${first} is blocked`, 'You won’t see each other any more. You can undo this on the Me tab, under Blocked members.');
      },
    );
  const askBlock = () =>
    Alert.alert(`Block ${first}?`, 'You won’t see each other’s posts, comments or profiles. If you’re friends, that ends, with your chat and streaks. They aren’t told.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: doBlock },
    ]);
  const sendReport = (reason: string) =>
    run(
      () => report(t, reason),
      () =>
        Alert.alert('Thank you, we’ll review it', `${t.type === 'post' || t.type === 'comment' ? `You won’t see this ${t.type} any more. ` : ''}${first} isn’t told who reported it.`, [
          { text: `Block ${first} too`, style: 'destructive', onPress: doBlock },
          { text: 'Done', style: 'cancel' },
        ]),
    );

  return (
    <Sheet visible={!!target} onClose={close} icon="shield-account-outline" eyebrow="Keep Tariq safe" title={`Report this ${WHAT[t.type]}`}>
      <T v="bodySm" color={colors.textMuted}>What’s wrong? {first} isn’t told who reported it.</T>
      {REASONS.map((r) => (
        <Pressable
          key={r.id}
          accessibilityRole="button"
          disabled={busy}
          onPress={() => sendReport(r.id)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1, opacity: busy ? 0.5 : pressed ? 0.7 : 1 })}
        >
          <Icon name={r.icon} size={20} color={colors.gold} />
          <T v="bodyMd" style={{ flex: 1 }}>{r.label}</T>
          <Icon name="chevron-right" size={18} color={colors.textFaint} />
        </Pressable>
      ))}
      <GhostButton label={`Block ${first}`} icon="account-cancel-outline" tone="ember" onPress={busy ? undefined : askBlock} />
    </Sheet>
  );
}

/** The "more" button that opens the sheet. */
export function ReportButton({ target, size }: { target: ModerationTarget; size?: 'small' }) {
  const label = `Report or block ${target.person.name}`;
  if (size !== 'small') return <IconButton icon="dots-vertical" label={label} color={colors.textMuted} onPress={() => openModeration(target)} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={10} onPress={() => openModeration(target)}>
      <Icon name="dots-vertical" size={16} color={colors.textFaint} />
    </Pressable>
  );
}
