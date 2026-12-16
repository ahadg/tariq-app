// Tasbih count and preferences (saved on the device), plus the click and vibration
// that happen when one bead lands on the next.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BEAD_TYPES } from './tasbih';

export type Vibration = 'off' | 'light' | 'medium' | 'strong';

type Saved = {
  mode: 'beads' | 'counter';
  bead: string;
  /** 0 to 10 */
  volume: number;
  vibration: Vibration;
  target: number;
  dhikr: string;
  /** Beads counted since the last reset. */
  total: number;
  /** Beads counted on `day`, whatever the dhikr or resets. */
  today: number;
  day: string;
  /** Every bead ever counted on this phone. */
  lifetime: number;
};

const KEY = 'tariq.tasbih.v1';
const START: Saved = { mode: 'beads', bead: 'aqeeq', volume: 6, vibration: 'light', target: 33, dhikr: 'subhan', total: 0, today: 0, day: '', lifetime: 0 };
const todayKey = () => new Date().toDateString();
/** One bead more (or less, when undone) for today and for the lifetime count. */
const addBead = (s: Saved, by: 1 | -1) => ({ day: todayKey(), today: Math.max(0, (s.day === todayKey() ? s.today : 0) + by), lifetime: Math.max(0, s.lifetime + by) });
const IMPACT = { light: Haptics.ImpactFeedbackStyle.Soft, medium: Haptics.ImpactFeedbackStyle.Medium, strong: Haptics.ImpactFeedbackStyle.Heavy };

/** Time a bead takes to slide across the gap and hit the next one. */
export const SLIDE_MS = 120;

export function useTasbih() {
  const [saved, setSaved] = useState(START);
  const [ready, setReady] = useState(false);
  const bead = BEAD_TYPES.find((b) => b.id === saved.bead) ?? BEAD_TYPES[0];

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const { presets: _old, ...rest } = JSON.parse(raw); // the old three editable counts are gone
        // Counts saved before the lifetime number existed start from the round in progress.
        setSaved({ ...START, ...rest, lifetime: rest.lifetime ?? rest.total ?? 0, mode: 'beads' });
      })
      .catch(() => {})
      .finally(() => setReady(true));
    // Clicks respect the silent switch and don't interrupt a recitation.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, []);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
  }, [saved, ready]);

  // Three takes of the sound, so quick taps overlap and never sound identical.
  const players = [useAudioPlayer(bead.sounds[0]), useAudioPlayer(bead.sounds[1]), useAudioPlayer(bead.sounds[2])];
  const turn = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const click = (volume = saved.volume, vibration = saved.vibration, finished = false) => {
    if (volume > 0) {
      const p = players[turn.current++ % players.length];
      p.volume = (volume / 10) ** 1.5; // even-sounding steps
      p.seekTo(0).catch(() => {});
      p.play();
    }
    if (vibration === 'off') return;
    (finished ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(IMPACT[vibration])).catch(() => {});
  };

  const set = (patch: Partial<Saved>) => setSaved((s) => ({ ...s, ...patch }));

  return {
    ...saved,
    today: saved.day === todayKey() ? saved.today : 0,
    ready,
    bead,
    /** 1 to target within the current round; 0 before the first bead. */
    count: saved.total === 0 ? 0 : ((saved.total - 1) % saved.target) + 1,
    set,
    click,
    next: () => {
      setSaved((s) => ({ ...s, total: s.total + 1, ...addBead(s, 1) }));
      const finished = (saved.total + 1) % saved.target === 0;
      const t = setTimeout(() => {
        timers.current.delete(t);
        // The counter is silent: only the beads make a click.
        click(saved.mode === 'beads' ? saved.volume : 0, saved.vibration, finished);
      }, saved.mode === 'beads' ? SLIDE_MS : 0);
      timers.current.add(t);
    },
    undo: () => setSaved((s) => (s.total > 0 ? { ...s, total: s.total - 1, ...addBead(s, -1) } : s)),
  };
}

/** Beads counted today and in all, for other screens. Read again each time the screen shows. */
export function useTasbihCounts() {
  const [counts, setCounts] = useState({ today: 0, lifetime: 0 });
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(KEY)
        .then((raw) => {
          const s = raw ? (JSON.parse(raw) as Partial<Saved>) : {};
          setCounts({ today: s.day === todayKey() ? (s.today ?? 0) : 0, lifetime: s.lifetime ?? s.total ?? 0 });
        })
        .catch(() => {});
    }, []),
  );
  return counts;
}
