// Quran bookmarks / favorites / last read / khatam plan + daily azkar progress.
// Persisted locally with AsyncStorage. Azkar progress resets each day.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AZKAR } from './azkar';
import { DEFAULT_RECITER } from '@/config';
import { TOTAL_PAGES } from './quran';
import { nextAyah, pageOf } from '@/lib/quranText';
import { dayKey, type KhatamPlan, useKhatamSettings } from './khatam';
import { AppState } from 'react-native';

type Bookmark = { surah: number; ayah: number; at: number };
type Plan = KhatamPlan;

type Stored = {
  lastRead: Bookmark | null;
  /** days (YYYY-MM-DD) the Quran was read in the app, newest last */
  quranDays?: string[];
  bookmarks: Bookmark[];
  favoriteSurahs: number[];
  plan: Plan | null;
  favoriteAzkar: string[];
  reciter: string;
  /** "<reciter>:<surah>" entries downloaded for offline listening */
  downloads: string[];
  azkarDay: string;
  /** count per `${categoryId}:${dhikrId}` for azkarDay */
  azkarCounts: Record<string, number>;
  /** Last day a tasbih bead was counted */
  tasbihDay: string;
};

const KEY = 'tariq.devotion.v1';
const todayKey = () => new Date().toDateString();

const withToday = (days: string[] = []) => {
  const k = dayKey(new Date());
  return days.includes(k) ? days : [...days, k].slice(-400);
};

const EMPTY: Stored = {
  lastRead: null, // no resume point until the reader actually opens an ayah
  bookmarks: [],
  favoriteSurahs: [],
  plan: null,
  favoriteAzkar: [],
  reciter: DEFAULT_RECITER,
  downloads: [],
  azkarDay: todayKey(),
  azkarCounts: {},
  tasbihDay: '',
};

type Value = Stored & {
  setLastRead: (surah: number, ayah: number) => void;
  toggleBookmark: (surah: number, ayah: number) => void;
  isBookmarked: (surah: number, ayah: number) => boolean;
  toggleFavoriteSurah: (surah: number) => void;
  startPlan: (days: number, restDays?: number[]) => void;
  /** Add (or with a negative number, take back) pages read today. */
  logPages: (pages: number) => void;
  /** Mark the Quran read up to and including this ayah (from the reader). */
  markKhatamTo: (surah: number, ayah: number) => void;
  /** Correct where you are: total pages read so far. */
  setPagesRead: (pages: number) => void;
  /** Change the plan's length or rest days; progress is kept. */
  editPlan: (patch: Partial<Pick<Plan, 'days' | 'restDays'>>) => void;
  cancelPlan: () => void;
  planDay: number;
  pagesPerDay: number;
  countDhikr: (categoryId: string, dhikrId: string, max: number) => void;
  dhikrCount: (categoryId: string, dhikrId: string) => number;
  categoryProgress: (categoryId: string) => { done: number; total: number };
  toggleFavoriteDhikr: (key: string) => void;
  markTasbih: () => void;
  /** Today counts as a Quran day: some ayahs were read. */
  markQuranDay: () => void;
  setReciter: (id: string) => void;
  markDownloaded: (reciter: string, surah: number, downloaded: boolean) => void;
};

const Ctx = createContext<Value | null>(null);

export function DevotionProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Stored>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [wakes, setWakes] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = { ...EMPTY, ...JSON.parse(raw) } as Stored;
        if (saved.azkarDay !== todayKey()) {
          saved.azkarDay = todayKey();
          saved.azkarCounts = {};
        }
        setS(saved);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
    const sub = AppState.addEventListener('change', (st) => st === 'active' && setWakes((n) => n + 1));
    return () => sub.remove();
  }, []);

  // Khatam reminders follow the plan and what was read: re-plan when either changes.
  const k = useKhatamSettings();
  const kKey = `${k.daily.enabled}${k.daily.time}${k.catchUp.enabled}${k.catchUp.time}${k.sound}`;
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => useKhatamSettings.getState().replan(s.plan), 800);
    return () => clearTimeout(t);
  }, [loaded, s.plan, kKey, wakes]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (fn: (prev: Stored) => Stored) =>
    setS((prev) => {
      const base = prev.azkarDay === todayKey() ? prev : { ...prev, azkarDay: todayKey(), azkarCounts: {} };
      const next = fn(base);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });

  const value = useMemo<Value>(() => {
    const planDay = s.plan ? Math.min(s.plan.days, Math.floor((Date.now() - s.plan.startedAt) / 86400000) + 1) : 0;
    const pagesPerDay = s.plan ? Math.ceil(TOTAL_PAGES / s.plan.days) : 0;
    const dhikrCount = (c: string, d: string) => s.azkarCounts[`${c}:${d}`] ?? 0;
    return {
      ...s,
      planDay,
      pagesPerDay,
      setLastRead: (surah, ayah) =>
        update((p) => {
          return { ...p, lastRead: { surah, ayah, at: Date.now() }, quranDays: withToday(p.quranDays) };
        }),
      toggleBookmark: (surah, ayah) =>
        update((p) => {
          const has = p.bookmarks.some((b) => b.surah === surah && b.ayah === ayah);
          return { ...p, bookmarks: has ? p.bookmarks.filter((b) => !(b.surah === surah && b.ayah === ayah)) : [{ surah, ayah, at: Date.now() }, ...p.bookmarks] };
        }),
      isBookmarked: (surah, ayah) => s.bookmarks.some((b) => b.surah === surah && b.ayah === ayah),
      toggleFavoriteSurah: (n) => update((p) => ({ ...p, favoriteSurahs: p.favoriteSurahs.includes(n) ? p.favoriteSurahs.filter((x) => x !== n) : [...p.favoriteSurahs, n] })),
      startPlan: (days, restDays = []) => update((p) => ({ ...p, plan: { days, startedAt: Date.now(), pagesRead: 0, log: {}, restDays } })),
      logPages: (pages) =>
        update((p) => {
          if (!p.plan) return p;
          const k = dayKey(new Date());
          const log = p.plan.log ?? {};
          const today = log[k] ?? 0;
          // Never below 0 for today, never past the last page.
          const add = Math.max(-today, Math.min(pages, TOTAL_PAGES - p.plan.pagesRead));
          if (!add) return p;
          const pagesRead = p.plan.pagesRead + add;
          if (pagesRead >= TOTAL_PAGES && p.plan.pagesRead < TOTAL_PAGES) {
            useKhatamSettings.getState().addCompleted();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          }
          return { ...p, plan: { ...p.plan, pagesRead, log: { ...log, [k]: today + add } } };
        }),
      markKhatamTo: (surah, ayah) =>
        update((p) => {
          if (!p.plan) return p;
          const next = nextAyah(surah, ayah);
          // Whole pages done: everything before the page the next ayah is on.
          const pagesRead = next ? pageOf(next.surah, next.ayah) - 1 : TOTAL_PAGES;
          const k = dayKey(new Date());
          const log = p.plan.log ?? {};
          const today = log[k] ?? 0;
          const delta = pagesRead - p.plan.pagesRead;
          if (pagesRead >= TOTAL_PAGES && p.plan.pagesRead < TOTAL_PAGES) {
            useKhatamSettings.getState().addCompleted();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          } else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          return { ...p, plan: { ...p.plan, pagesRead, at: next, log: { ...log, [k]: Math.max(0, today + delta) } } };
        }),
      setPagesRead: (pages) => update((p) => (p.plan ? { ...p, plan: { ...p.plan, pagesRead: Math.max(0, Math.min(TOTAL_PAGES, Math.round(pages))) } } : p)),
      editPlan: (patch) => update((p) => (p.plan ? { ...p, plan: { ...p.plan, ...patch } } : p)),
      cancelPlan: () => update((p) => ({ ...p, plan: null })),
      dhikrCount,
      countDhikr: (c, d, max) => {
        const cur = dhikrCount(c, d);
        if (cur >= max) return;
        Haptics.impactAsync(cur + 1 === max ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        update((p) => ({ ...p, azkarCounts: { ...p.azkarCounts, [`${c}:${d}`]: (p.azkarCounts[`${c}:${d}`] ?? 0) + 1 } }));
      },
      categoryProgress: (c) => {
        const cat = AZKAR.find((x) => x.id === c);
        if (!cat) return { done: 0, total: 0 };
        return { done: cat.items.filter((i) => dhikrCount(c, i.id) >= i.repeat).length, total: cat.items.length };
      },
      markTasbih: () => {
        if (s.tasbihDay !== todayKey()) update((p) => ({ ...p, tasbihDay: todayKey() }));
      },
      markQuranDay: () => {
        if (!(s.quranDays ?? []).includes(dayKey(new Date()))) update((p) => ({ ...p, quranDays: withToday(p.quranDays) }));
      },
      setReciter: (id) => update((p) => ({ ...p, reciter: id })),
      markDownloaded: (r, n, on) =>
        update((p) => {
          const key = `${r}:${n}`;
          const rest = p.downloads.filter((x) => x !== key);
          return { ...p, downloads: on ? [...rest, key] : rest };
        }),
      toggleFavoriteDhikr: (k) => update((p) => ({ ...p, favoriteAzkar: p.favoriteAzkar.includes(k) ? p.favoriteAzkar.filter((x) => x !== k) : [...p.favoriteAzkar, k] })),
    };
  }, [s]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDevotion() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useDevotion must be used inside DevotionProvider');
  return ctx;
}
