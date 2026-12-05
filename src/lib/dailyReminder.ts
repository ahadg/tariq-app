// Daily local reminders (expo-notifications). On the web preview nothing is
// scheduled; callers just save the setting.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { timeToMinutes } from '@/data/tahajjud';

export const canScheduleReminders = Platform.OS !== 'web';

/** Schedules a notification every day at `time` ("HH:MM"). Returns its id, or undefined if it couldn't. */
export async function scheduleDaily(time: string, content: { title: string; body: string; sound: boolean; route: string }): Promise<string | undefined> {
  if (!canScheduleReminders) return undefined;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return undefined;
  const mins = timeToMinutes(time);
  return Notifications.scheduleNotificationAsync({
    content: { title: content.title, body: content.body, sound: content.sound, data: { route: content.route } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(mins / 60), minute: mins % 60 },
  });
}

export async function cancelReminder(id?: string) {
  if (canScheduleReminders && id) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}
