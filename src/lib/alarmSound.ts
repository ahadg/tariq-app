// Turns the chosen alarm sound into something the native alarm can play at night.
// For the wake-up ayah, the bundled clip (recitation, or the Urdu/English translation)
// is copied into the app's own storage, so it plays offline and survives cache clears.
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { ALARM_SOUNDS, WAKE_VOICES, WAKE_VOICE_CLIPS } from '@/data/tahajjud';
import { nativeAlarm } from './nativeAlarm';

/** The alarm sound id that means "ring with the wake-up ayah". */
export const AYAH_TONE = 'ayah';

/** The clip the alarm plays for this ayah and language. Streamed languages fall back to the Arabic recitation. */
export function ayahAlarmClip(soundId: string, voiceId = 'ar'): { module: number; name: string } {
  const ayah = ALARM_SOUNDS.find((s) => s.id === soundId) ?? ALARM_SOUNDS[0];
  const voice = WAKE_VOICES.find((v) => v.id === voiceId);
  if (voice?.bundled) return { module: WAKE_VOICE_CLIPS[ayah.id][voice.bundled], name: `tariq_ayah_${ayah.id}_${voice.bundled}.m4a` };
  return { module: ayah.clip, name: `tariq_ayah_${ayah.id}_ar.m4a` };
}

/** A file:// path the native alarm can play for the wake-up ayah. */
export async function ayahAlarmSound(soundId: string, voiceId?: string): Promise<string> {
  const clip = ayahAlarmClip(soundId, voiceId);
  const dir = new Directory(Paths.document, 'alarm-sounds');
  if (!dir.exists) dir.create({ intermediates: true });
  const dest = new File(dir, clip.name);
  if (!dest.exists) {
    const asset = Asset.fromModule(clip.module);
    await asset.downloadAsync();
    if (!asset.localUri) throw new Error('Could not load the ayah audio');
    new File(asset.localUri).copy(dest);
  }
  // iPhone alarms read sounds from Library/Sounds by file name.
  if (Platform.OS === 'ios' && nativeAlarm) return nativeAlarm.importSound(dest.uri, clip.name);
  return dest.uri;
}
