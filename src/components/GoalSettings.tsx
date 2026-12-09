// Goals settings sheet: the daily reminder, the late streak nudge, and a test
// button that sends each reminder in a few seconds so you can see it.
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { useGoalAuto } from './GoalBits';
import { useGoals } from '@/data/goals';
import { DAILY_PRESETS, NUDGE_PRESETS, askGoalReminderPermission, planGoalReminders, reminderText, useGoalSettings } from '@/data/goalSettings';
import { canScheduleReminders } from '@/lib/dailyReminder';
import { colors, radius } from '@/theme/tokens';
import { ReminderCard, SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { GhostButton, Icon, Row, T } from './ui';

const TEST_SECONDS = 5;

/** Keeps goal reminders planned. Mounted once, inside the app's providers. */
export function GoalReminderPlanner() {
  const goals = useGoals((g) => g.goals);
  const auto = useGoalAuto();
  const s = useGoalSettings();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ goals, auto });
  latest.current = { goals, auto };
  const plan = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => useGoalSettings.getState().replan(latest.current.goals, latest.current.auto), 800);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(plan, [goals, auto.prayers, auto.quranDays, s.daily, s.nudge, s.skipWhenDone, s.sound]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && plan());
    return () => sub.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export function GoalSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useGoalSettings();
  const goals = useGoals((g) => g.goals);
  const auto = useGoalAuto();
  const [msg, setMsg] = useState<string | null>(null);
  const next = planGoalReminders(goals, auto, s)[0];
  const turnOn = async (kind: 'daily' | 'nudge', enabled: boolean) => {
    if (enabled && canScheduleReminders && !(await askGoalReminderPermission())) {
      setMsg('Notifications are off for Tariq. Turn them on in your phone’s settings.');
      return;
    }
    s.set({ [kind]: { ...s[kind], enabled } });
  };
  const test = async (kind: 'daily' | 'nudge') => {
    const text = reminderText(kind, goals, auto, new Date(), true) ?? {
      title: kind === 'daily' ? 'Tawbah · day 3 of 21' : 'Keep your 2-day streak',
      body: kind === 'daily' ? '2 of 4 deeds left today. You’re nearly there.' : 'Tawbah: 2 deeds left before the day ends. Allah loves those who keep going.',
      route: '/goals',
    };
    if (Platform.OS === 'web') return setMsg(`On the phone this arrives as: “${text.title}”, ${text.body}`);
    if (!(await askGoalReminderPermission())) return setMsg('Notifications are off for Tariq. Turn them on in your phone’s settings.');
    await Notifications.scheduleNotificationAsync({
      content: { title: text.title, body: text.body, sound: s.sound, data: { route: text.route } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: TEST_SECONDS },
    });
    setMsg(`Sent. It arrives in ${TEST_SECONDS} seconds: lock your phone now, then tap it.${goals.length ? '' : ' (Sample text: start a goal to see your own.)'}`);
  };

  return (
    <Sheet visible={visible} onClose={onClose} icon="cog-outline" eyebrow="Goals settings" title="Reminders">
      <SheetLabel>Daily reminder</SheetLabel>
      <ReminderCard title="Today’s goal deeds" icon="bell-ring-outline" tint={['#FDBA74', '#F472B6']} enabled={s.daily.enabled} time={s.daily.time} presets={DAILY_PRESETS} onToggle={(v) => turnOn('daily', v)} onTime={(time) => s.set({ daily: { ...s.daily, time } })} />
      <ReminderCard title="Streak nudge" icon="fire" tint={['#FDE68A', '#FB923C']} enabled={s.nudge.enabled} time={s.nudge.time} presets={NUDGE_PRESETS} onToggle={(v) => turnOn('nudge', v)} onTime={(time) => s.set({ nudge: { ...s.nudge, time } })} />
      <T v="bodySm" color={colors.textFaint}>The nudge only comes on a day you haven’t finished yet, so your streak doesn’t end without a warning.</T>

      <SheetLabel>Options</SheetLabel>
      <ToggleRow icon="check-all" title="Skip days I finish" sub="No daily reminder once all of today’s deeds are done" value={s.skipWhenDone} onChange={(skipWhenDone) => s.set({ skipWhenDone })} />
      <ToggleRow icon="volume-high" title="Reminder sound" sub="Off shows a silent notification" value={s.sound} onChange={(sound) => s.set({ sound })} />

      <View style={{ gap: 4, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
        <Row gap={8}>
          <Icon name="calendar-clock" size={16} color={colors.gold} />
          <T v="labelMd" color={colors.gold}>Next reminder</T>
        </Row>
        <T v="bodySm" color={colors.textMuted}>
          {next ? `${next.at.toLocaleDateString(undefined, { weekday: 'short' })} ${next.at.toTimeString().slice(0, 5)} · ${next.title}` : goals.length ? 'None planned. Turn a reminder on above.' : 'Start a goal and reminders begin.'}
        </T>
        {!canScheduleReminders ? <T v="bodySm" color={colors.textFaint}>Reminders work in the phone app. Here they are only saved.</T> : null}
      </View>

      <SheetLabel>Try it</SheetLabel>
      <GhostButton label={`Send the daily reminder in ${TEST_SECONDS} seconds`} icon="bell-ring-outline" onPress={() => test('daily')} />
      <GhostButton label={`Send the streak nudge in ${TEST_SECONDS} seconds`} icon="fire" onPress={() => test('nudge')} />
      {msg ? <T v="bodySm" color={colors.text}>{msg}</T> : null}
    </Sheet>
  );
}
