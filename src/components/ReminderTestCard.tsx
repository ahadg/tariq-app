// TEMPORARY (test mode): send a screen's real reminders a few seconds from now,
// so you can see how they look and where tapping them takes you. Shown only in
// development builds with Test mode on (Me tab). Remove before release.
import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { useTestMode } from '@/data/testMode';
import { colors, radius } from '@/theme/tokens';
import { GhostButton, Icon, type IconName, Row, T } from './ui';

export type TestReminder = { label: string; icon: IconName; title: string; body: string; route: string };

const SECONDS = 5;

export function ReminderTestCard({ reminders }: { reminders: TestReminder[] }) {
  const on = useTestMode((x) => x.on);
  const [msg, setMsg] = useState<string | null>(null);
  if (!__DEV__ || !on || !reminders.length) return null;

  const send = async (r: TestReminder) => {
    if (Platform.OS === 'web') return setMsg('Reminders only work in the phone app, not the web preview.');
    const perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return setMsg('Notifications are not allowed for Tariq. Turn them on in your phone’s settings.');
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, sound: true, data: { route: r.route } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: SECONDS },
    });
    setMsg(`“${r.label}” arrives in ${SECONDS} seconds. Lock your phone now, then tap it.`);
  };

  return (
    <View style={{ gap: 8, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.emeraldBright, backgroundColor: 'rgba(16,185,129,0.08)' }}>
      <Row gap={8}>
        <Icon name="flask-outline" size={18} color={colors.emeraldBright} />
        <T v="labelXs" color={colors.emeraldBright}>Test mode · reminders</T>
      </Row>
      {reminders.map((r) => (
        <GhostButton key={r.label} label={`Send “${r.label}” in ${SECONDS} seconds`} icon={r.icon} onPress={() => send(r)} />
      ))}
      {msg ? <T v="bodySm" color={colors.text}>{msg}</T> : null}
    </View>
  );
}
