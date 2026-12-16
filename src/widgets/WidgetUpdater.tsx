// Keeps the home-screen widgets in step with the app: whenever something they
// show changes, and each time the app opens or is left.
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { usePrayers } from '@/data/PrayerContext';
import { currentPlace, usePrayerSettings } from '@/data/prayerSettings';
import { useClockFormat } from '@/lib/timeFormat';
import { useServerBuddies } from '@/server/buddies';
import { showWidgets } from './native';
import { planWidgets } from './plan';

export function WidgetUpdater() {
  const [wakes, setWakes] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'inactive' && setWakes((n) => n + 1));
    return () => sub.remove();
  }, []);
  const { history } = usePrayers();
  const ps = usePrayerSettings();
  const h12 = useClockFormat((s) => s.h12);
  const buddies = useServerBuddies((s) => s.buddies);
  const buddiesLoaded = useServerBuddies((s) => !!s.today);
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        showWidgets(planWidgets({ place: currentPlace(ps).name, history, buddies: buddiesLoaded ? buddies : null }));
      } catch (e) {
        if (__DEV__) console.warn('Widgets were not updated', e);
      }
    }, 600);
    return () => clearTimeout(id);
  }, [history, buddies, buddiesLoaded, h12, ps.place, ps.method, ps.asr, ps.highLat, ps.offsets, wakes]); // eslint-disable-line react-hooks/exhaustive-deps
  // Signing out: friends' names leave the home screen.
  useEffect(() => () => showWidgets({ BuddyWidget: [{ at: Date.now(), label: 'Buddy streaks', title: 'Sign in to Tariq', line: 'to see your streaks', url: 'tariq://' }] }), []);
  return null;
}
