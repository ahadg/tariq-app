// When someone taps "Start Tahajjud" on the full-screen alarm, the app opens and
// this starts tonight's session and shows the Tahajjud Station.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useTahajjud } from '@/data/TahajjudContext';
import { nativeAlarm } from '@/lib/nativeAlarm';

export function AlarmLaunch() {
  const t = useTahajjud();
  useEffect(() => {
    if (!nativeAlarm || !t.ready) return;
    const check = () => {
      if (nativeAlarm?.consumeLaunchAction() !== 'start') return;
      t.startSession();
      // Give navigation a moment to mount on a cold start.
      setTimeout(() => router.push('/tahajjud'), 300);
    };
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, [t.ready, t.startSession]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
