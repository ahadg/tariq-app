// Opens the right screen after a full-screen alarm:
//  - "Start Tahajjud" starts tonight's session and shows the Tahajjud Station.
//  - "I'm up" on a Fajr alarm counts the Fajr wake-up.
//  - "Wake-up task" opens the task that stops the alarm. On Android the alarm is
//    still ringing then, so opening the app any other way also brings up the task.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useTahajjud } from '@/data/TahajjudContext';
import { wakeTaskScreen } from '@/data/wakeTasks';
import { nativeAlarm } from '@/lib/nativeAlarm';

export function AlarmLaunch() {
  const t = useTahajjud();
  useEffect(() => {
    if (!nativeAlarm || !t.ready) return;
    // Give navigation a moment to mount on a cold start.
    const go = (route: string) => setTimeout(() => router.push(route as never), 300);
    const check = () => {
      const action = nativeAlarm?.consumeLaunchAction();
      if (action === 'start') {
        t.startSession();
        go('/tahajjud');
        return;
      }
      if (action === 'fajr') {
        if (!wakeTaskScreen.open) go('/wake-task?kind=fajr&skip=1');
        return;
      }
      if (action?.startsWith('task:')) {
        if (!wakeTaskScreen.open) go(`/wake-task?kind=${action.slice(5) === 'fajr' ? 'fajr' : 'tahajjud'}`);
        return;
      }
      const ringing = nativeAlarm?.ringing?.();
      if (ringing?.task && !wakeTaskScreen.open) go(`/wake-task?kind=${ringing.kind === 'fajr' ? 'fajr' : 'tahajjud'}`);
    };
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, [t.ready, t.startSession]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
