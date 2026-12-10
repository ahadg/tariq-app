// Friend streaks: the engine that counts your side automatically, the
// after-prayers "tell your buddies" prompt, and the settings sheet with tests.
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { AppState, Modal, Platform, Pressable, View } from 'react-native';
import { useDevotion } from '@/data/DevotionContext';
import { usePrayers } from '@/data/PrayerContext';
import { useTahajjud } from '@/data/TahajjudContext';
import { BUDDY_MILESTONES, buddyDeeds, useSocial } from '@/data/social';
import { RISK_PRESETS, STREAK_DEEDS, dayKey, friendDidText, morningText, riskText, shareText, useBuddySettings, type StreakDeed } from '@/data/buddyStreaks';
import { canScheduleReminders } from '@/lib/dailyReminder';
import { useAccount } from '@/server/account';
import { saveNotificationSettings, sendTestPush, useServerBuddies } from '@/server/buddies';
import { useChat } from '@/server/chat';
import { colors, radius, space } from '@/theme/tokens';
import { ReminderCard, SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { MilestoneCelebration } from './Streaks';
import { GhostButton, GoldButton, Icon, Row, T } from './ui';

/** Which deeds you have done today, from the rest of the app. */
function useMyDoneToday(): Record<StreakDeed, boolean> {
  const { fulfilled } = usePrayers();
  const t = useTahajjud();
  const d = useDevotion();
  const today = dayKey();
  return {
    prayer: fulfilled >= 5,
    tahajjud: t.prayedTonight > 0,
    tasbih: d.tasbihDay === new Date().toDateString(),
    quran: (d.quranDays ?? []).includes(today),
    azkar: Object.values(d.azkarCounts).some((n) => n > 0),
  };
}

/** Mounted once inside the providers. */
export function BuddyStreakEngine() {
  const social = useSocial();
  const s = useBuddySettings();
  const done = useMyDoneToday();
  const today = dayKey();
  const [ask, setAsk] = useState(false);
  const [celebrate, setCelebrate] = useState<{ name: string; milestone: (typeof BUDDY_MILESTONES)[number] } | null>(null);
  const withPrayer = social.buddies.filter((b) => b.deeds.prayer);

  const userId = useAccount((a) => a.userId);
  const server = useServerBuddies();
  const live = !!userId;
  const serverHasPrayer = server.buddies.some((b) => b.deeds.some((d) => d.deed === 'prayer'));

  // Your side counts by itself. Prayers wait for your OK when sharing is "ask first".
  useEffect(() => {
    for (const { id } of STREAK_DEEDS) {
      if (!done[id]) continue;
      if (id === 'prayer' && s.shareMode === 'ask' && s.prayerSharedOn !== today) continue;
      social.markMine(id);
      if (live) server.mark(id, today); // only "done" reaches the server, once a day
    }
  }, [done.prayer, done.tahajjud, done.tasbih, done.quran, done.azkar, s.shareMode, s.prayerSharedOn, social.buddies.length, live, today]); // eslint-disable-line react-hooks/exhaustive-deps

  // Signed in: say hello (time zone, push token), load buddies, and keep them fresh.
  useEffect(() => {
    if (!live) return server.clear();
    useAccount.getState().hello();
    server.refresh();
    useChat.getState().loadChats(); // for the unread badge
    const app = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      useServerBuddies.getState().refresh();
      useChat.getState().loadChats();
    });
    const push = Platform.OS === 'web' ? null : Notifications.addNotificationReceivedListener((n) => {
      if (n.request.content.data?.type === 'message') useChat.getState().loadChats();
      else useServerBuddies.getState().refresh();
    });
    return () => {
      app.remove();
      push?.remove();
    };
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps

  // Your reminder settings live on the server too, which sends the pushes.
  useEffect(() => {
    if (!live) return;
    const id = setTimeout(() => {
      saveNotificationSettings({ friendDone: s.friendDid.enabled, atRisk: s.atRisk.enabled, atRiskTime: s.atRisk.time, morning: s.morning.enabled, sound: s.sound, shareMode: s.shareMode }).catch(() => {});
    }, 1000);
    return () => clearTimeout(id);
  }, [live, s.friendDid.enabled, s.atRisk.enabled, s.atRisk.time, s.morning.enabled, s.sound, s.shareMode]);

  // Celebrate a badge the moment a shared streak reaches it today (whichever side finished last).
  // Celebrated badges are saved, so reopening the app doesn't show them again.
  useEffect(() => {
    if (!useBuddySettings.persist.hasHydrated()) return;
    const done = new Set(useBuddySettings.getState().celebrated);
    for (const b of social.buddies)
      for (const d of buddyDeeds(b)) {
        const m = d.st.lastBoth === today ? BUDDY_MILESTONES.find((x) => x.days === d.st.days) : undefined;
        const key = `${b.personId}:${d.deed}:${d.st.days}:${today}`;
        if (!m || done.has(key)) continue;
        s.set({ celebrated: [...useBuddySettings.getState().celebrated, key].slice(-50) });
        setCelebrate({ name: social.person(b.personId)?.name.split(' ')[0] ?? 'your buddy', milestone: m });
        return;
      }
  }, [social.buddies]); // eslint-disable-line react-hooks/exhaustive-deps

  // After the fifth prayer: "Tell your buddies?" once a day.
  useEffect(() => {
    if (done.prayer && s.shareMode === 'ask' && (withPrayer.length || serverHasPrayer) && s.prayerSharedOn !== today && s.prayerAskedOn !== today) setAsk(true);
  }, [done.prayer, s.shareMode, withPrayer.length, serverHasPrayer, s.prayerSharedOn, s.prayerAskedOn, today]);

  // Tonight's "streak at risk" reminder, planned from your side.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const plan = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      // Signed in, the server sends "streak at risk", so the phone doesn't too.
      if (useAccount.getState().userId) return useBuddySettings.getState().planRisk([]);
      const risky = social.buddies.flatMap((b) =>
        buddyDeeds(b)
          .filter((d) => d.days > 0 && !d.mine)
          .map((d) => ({ name: social.person(b.personId)?.name.split(' ')[0] ?? 'your buddy', deed: d.deed, days: d.days, theirs: d.theirs })),
      );
      useBuddySettings.getState().planRisk(risky);
    }, 800);
  };
  useEffect(plan, [social.buddies, s.atRisk, s.sound, live]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && plan());
    return () => sub.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const names = live
    ? server.buddies.filter((b) => b.deeds.some((d) => d.deed === 'prayer')).map((b) => b.friend.name.split(' ')[0])
    : withPrayer.map((b) => social.person(b.personId)?.name.split(' ')[0] ?? 'your buddy');
  const text = shareText(names);
  return (
    <>
      <Modal transparent animationType="fade" visible={ask} onRequestClose={() => setAsk(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(5,7,15,0.8)', justifyContent: 'center', padding: space.lg }}>
          <View style={{ gap: 12, padding: space.lg, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: '#111A2E' }}>
            <Row gap={10}>
              <Icon name="mosque" size={26} color={colors.gold} />
              <T v="headlineSm" style={{ flex: 1 }}>{text.title}</T>
            </Row>
            <T v="bodyMd" color={colors.textMuted}>{text.body}</T>
            <T v="bodySm" color={colors.textFaint}>They only see that you prayed, nothing else.</T>
            <GoldButton label={`Tell ${names.length === 1 ? names[0] : 'them'}`} icon="send" onPress={() => { s.set({ prayerSharedOn: today, prayerAskedOn: today }); setAsk(false); }} />
            <GhostButton label="Not today" onPress={() => { s.set({ prayerAskedOn: today }); setAsk(false); }} />
          </View>
        </View>
      </Modal>
      <MilestoneCelebration milestone={celebrate?.milestone ?? null} name={celebrate?.name ?? ''} onClose={() => setCelebrate(null)} />
    </>
  );
}

const TEST_SECONDS = 5;

export function BuddySettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useBuddySettings();
  const social = useSocial();
  const [msg, setMsg] = useState<string | null>(null);
  // Sample names and streaks for the tests: your first buddy if you have one.
  const b = social.buddies[0];
  const name = (b && social.person(b.personId)?.name.split(' ')[0]) || 'Zayd';
  const first = b ? buddyDeeds(b)[0] : undefined;
  const deed: StreakDeed = first?.deed ?? 'tasbih';
  const days = first?.days || 6;

  const live = !!useAccount((a) => a.userId);
  const send = async (label: string, text: { title: string; body: string }, kind?: 'friendDone' | 'atRisk' | 'morning') => {
    if (live && kind) {
      // A real push from the server, through Expo, to every phone you're signed in on.
      try {
        const r = await sendTestPush(kind);
        if (r?.sent === false) return setMsg(`Nothing to send for “${label}” yet: you need a buddy with a streak first.`);
        if (!useAccount.getState().pushToken) return setMsg('The server sent it, but this phone has no push token yet. Allow notifications for Tariq, then reopen the app.');
        return setMsg(`The server sent “${label}” to your phone. It can take a few seconds.`);
      } catch (e) {
        return setMsg(e instanceof Error ? e.message : 'The server could not send it.');
      }
    }
    if (Platform.OS === 'web') return setMsg(`On the phone, “${label}” arrives as: ${text.title}. ${text.body}`);
    const perm = await Notifications.requestPermissionsAsync().catch(() => null);
    if (!perm?.granted) return setMsg('Notifications are off for Tariq. Turn them on in your phone’s settings.');
    await Notifications.scheduleNotificationAsync({
      content: { title: text.title, body: text.body, sound: s.sound, data: { route: '/messages' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: TEST_SECONDS },
    });
    setMsg(`“${label}” arrives in ${TEST_SECONDS} seconds. Lock your phone now.`);
  };
  const tests: { label: string; icon: Parameters<typeof GhostButton>[0]['icon']; text: { title: string; body: string }; kind?: 'friendDone' | 'atRisk' | 'morning' }[] = [
    { label: 'Your friend did it', icon: 'account-heart', text: friendDidText(name, deed, days), kind: 'friendDone' },
    { label: 'Tell your buddies', icon: 'mosque', text: shareText([name]) },
    { label: 'Streak at risk', icon: 'timer-sand', text: riskText([{ name, deed, days, theirs: true }]), kind: 'atRisk' },
    { label: 'Morning update', icon: 'weather-sunset-up', text: morningText(name, deed, days + 1, true), kind: 'morning' },
  ];

  return (
    <Sheet visible={visible} onClose={onClose} icon="account-heart" eyebrow="Friend streaks" title="Streak reminders">
      <SheetLabel>Notifications</SheetLabel>
      <ToggleRow icon="account-heart" title="When a buddy does a deed" sub="“Zayd finished his tasbih. Your turn.”" value={s.friendDid.enabled} onChange={(enabled) => s.set({ friendDid: { enabled } })} />
      <ReminderCard title="Streak at risk" icon="timer-sand" tint={['#FDBA74', '#EF4444']} enabled={s.atRisk.enabled} time={s.atRisk.time} presets={RISK_PRESETS} onToggle={(enabled) => s.set({ atRisk: { ...s.atRisk, enabled } })} onTime={(time) => s.set({ atRisk: { ...s.atRisk, time } })} />
      <T v="bodySm" color={colors.textFaint}>Only on days a shared deed is still missing, before the streak ends at midnight.</T>
      <ToggleRow icon="weather-sunset-up" title="Morning update" sub="Whether yesterday’s streaks were kept" value={s.morning.enabled} onChange={(enabled) => s.set({ morning: { enabled } })} />
      <ToggleRow icon="volume-high" title="Sound" sub="Off shows silent notifications" value={s.sound} onChange={(sound) => s.set({ sound })} />

      <SheetLabel>Sharing your prayers</SheetLabel>
      <Row gap={8}>
        {([['ask', 'Ask me first', 'After the fifth prayer'], ['auto', 'Automatically', 'As soon as all five are logged']] as const).map(([id, title, sub]) => {
          const on = s.shareMode === id;
          return (
            <Pressable key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => s.set({ shareMode: id })} style={{ flex: 1, gap: 2, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : colors.glass1 }}>
              <T v="labelMd" color={on ? colors.gold : colors.text}>{title}</T>
              <T v="bodySm" color={colors.textFaint}>{sub}</T>
            </Pressable>
          );
        })}
      </Row>
      <T v="bodySm" color={colors.textFaint}>Other deeds count by themselves. Buddies only ever see done or not done, never how much or when.</T>

      <SheetLabel>Try it</SheetLabel>
      {tests.map((t) => (
        <GhostButton key={t.label} label={live && t.kind ? `Server push: “${t.label}”` : `Send “${t.label}” in ${TEST_SECONDS} s`} icon={t.icon} onPress={() => send(t.label, t.text, t.kind)} />
      ))}
      {msg ? <T v="bodySm" color={colors.text}>{msg}</T> : null}
      <T v="bodySm" color={colors.textFaint}>
        {live ? 'Signed in: “a buddy did it”, “streak at risk” and the morning update come from the Tariq server.' : 'Friends’ activity is sample data until you sign in; then the reminders come from the Tariq server.'}{canScheduleReminders ? '' : ' Notifications work in the phone app only.'}
      </T>
    </Sheet>
  );
}
