// Android 14 and later doesn't let a new app ring at an exact time until the person
// allows it, and without it the Adhan can come up to an hour late. This card asks,
// and is gone once allowed. Nothing shows on iPhone or web.
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { replanPrayerAlerts, usePrayerSettings } from '@/data/prayerSettings';
import { colors } from '@/theme/tokens';
import { Card, GhostButton, Icon, Row, T } from './ui';

export function OnTimeAlerts() {
  const wanted = usePrayerSettings((s) => Object.values(s.alerts).some((k) => k !== 'off'));
  const [late, setLate] = useState(false);

  const check = useCallback(async () => {
    const perm = await Notifications.getExactAlarmPermissionsAsync().catch(() => null);
    setLate((was) => {
      const now = perm ? !perm.granted : false;
      if (was && !now) replanPrayerAlerts(); // just allowed: set today's alerts again, on the minute
      return now;
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    check();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, [check]);

  if (!late || !wanted) return null;
  return (
    <Card variant="gold" style={{ gap: 10 }}>
      <Row gap={10} style={{ alignItems: 'flex-start' }}>
        <Icon name="clock-alert-outline" size={20} color={colors.gold} />
        <T v="bodySm" style={{ flex: 1 }}>Your phone may ring the Adhan late. Allow “Alarms & reminders” for Tariq so it comes right at prayer time.</T>
      </Row>
      <GhostButton label="Allow on-time Adhan" icon="check" tone="gold" onPress={() => Notifications.requestExactAlarmPermissionsAsync().then(check, check)} />
    </Card>
  );
}
