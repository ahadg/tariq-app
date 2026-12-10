// When a prayer alert arrives while Tariq is open, play its Adhan in full here
// (the notification itself stays silent then; see the handler in TahajjudContext).
import { useAudioPlayer } from 'expo-audio';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { ADHAN_VOICES, type AdhanVoice } from '@/data/prayerSettings';

export function AdhanWhenOpen() {
  const player = useAudioPlayer(null);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationReceivedListener((n) => {
      const voice = n.request.content.data?.adhan as AdhanVoice | undefined;
      if (!voice || !ADHAN_VOICES[voice]) return;
      player.replace(ADHAN_VOICES[voice].full);
      player.seekTo(0).catch(() => {});
      player.play();
    });
    return () => sub.remove();
  }, [player]);
  return null;
}
