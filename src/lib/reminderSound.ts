// Schedules reminders with the notification sound chosen in Me (data/notificationSound).
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { chosenSound, NOTIFICATION_SOUNDS, usable, useNotificationSound } from '@/data/notificationSound';

/** Friend streak pushes from the server name these two (tariq-backend, push.service). */
const FRIENDS_CHANNEL = 'friend_streaks';
const SILENT_CHANNEL = 'reminders_silent';

/**
 * Makes the Android channel for the chosen sound and removes the ones for the others: Android
 * fixes a channel's sound when it's made, so each sound has its own. Returns its id.
 */
export async function soundChannel(prefix: string, name: string) {
  const { id, file } = await chosenSound();
  if (Platform.OS !== 'android') return undefined;
  const channel = `${prefix}_sound_${id}`;
  await Notifications.setNotificationChannelAsync(channel, { name, importance: Notifications.AndroidImportance.HIGH, ...(file ? { sound: file } : {}) }).catch(() => {});
  const others = NOTIFICATION_SOUNDS.filter((s) => s.id !== id).map((s) => `${prefix}_sound_${s.id}`);
  const older = NOTIFICATION_SOUNDS.map((s) => `${prefix}_${s.id}`); // could be stuck on the phone's own sound, made by a build without the file
  await Promise.all([...others, ...older].map((c) => Notifications.deleteNotificationChannelAsync(c).catch(() => {})));
  return channel;
}

async function silentChannel() {
  if (Platform.OS !== 'android') return undefined;
  await Notifications.setNotificationChannelAsync(SILENT_CHANNEL, { name: 'Reminders, no sound', importance: Notifications.AndroidImportance.HIGH, sound: null }).catch(() => {});
  return SILENT_CHANNEL;
}

/** Friend streak pushes are sent by the server, which always asks for the Tariq chime. */
export async function ensureFriendsChannel() {
  if (Platform.OS !== 'android') return;
  // Not made until the build has the chime, as the channel could never get it later. Pushes still arrive, with the phone's own sound.
  const { file } = await usable('chime');
  if (file) await Notifications.setNotificationChannelAsync(FRIENDS_CHANNEL, { name: 'Friend streaks', importance: Notifications.AndroidImportance.HIGH, sound: file }).catch(() => {});
  await silentChannel();
  await Promise.all(['buddies', 'friends'].map((c) => Notifications.deleteNotificationChannelAsync(c).catch(() => {}))); // older ones
}

/** What to pass as a notification's `sound` for the chosen one. */
export const contentSound = async (): Promise<string | true> => (await chosenSound()).file ?? true;

type Trigger = Notifications.DateTriggerInput | Notifications.DailyTriggerInput | Notifications.WeeklyTriggerInput | Notifications.TimeIntervalTriggerInput;
type Content = { title: string; body: string; sound: boolean; route: string };

async function schedule(content: Content, trigger: Trigger, identifier?: string) {
  const channelId = content.sound ? await soundChannel('reminders', 'Reminders') : await silentChannel();
  return Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: content.title,
      body: content.body,
      sound: content.sound ? await contentSound() : false,
      // Kept so a new sound can be given to reminders that are already planned.
      data: { route: content.route, reminder: JSON.stringify({ content, trigger }) },
    },
    trigger: channelId ? { ...trigger, channelId } : trigger,
  });
}

/** Schedules one reminder with the chosen sound, or silent when `sound` is off. Returns its id. */
export const scheduleReminder = (content: Content, trigger: Trigger) => schedule(content, trigger);

/** Gives every planned reminder the sound chosen now. They keep their ids, so whoever planned them can still cancel them. */
async function updatePlannedReminders() {
  for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
    const saved = n.content.data?.reminder;
    if (typeof saved !== 'string') continue;
    const { content, trigger } = JSON.parse(saved) as { content: Content; trigger: Trigger };
    if (trigger.type === Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL) continue; // a test, seconds away
    if (trigger.type === Notifications.SchedulableTriggerInputTypes.DATE) {
      trigger.date = new Date(trigger.date);
      if (trigger.date.getTime() <= Date.now()) continue;
    }
    await schedule(content, trigger, n.identifier).catch(() => undefined);
  }
}

/** Runs on app start and when another sound is chosen; does nothing if planned reminders already have the sound. */
async function applySound() {
  const sound = `channel-2:${(await chosenSound()).id}`;
  if (useNotificationSound.getState().applied === sound) return;
  await updatePlannedReminders();
  useNotificationSound.setState({ applied: sound });
}

if (Platform.OS !== 'web') {
  let applying = applySound().catch(() => undefined);
  useNotificationSound.subscribe((now, before) => {
    if (now.sound !== before.sound) applying = applying.then(applySound).catch(() => undefined);
  });
}
