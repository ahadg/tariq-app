// Quran bookmarks / favorites / last read / khatam plan + daily azkar progress.
// Persisted locally with AsyncStorage. Azkar progress resets each day.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AZKAR } from './azkar';
import { DEFAULT_RECITER } from '@/config';
import { TOTAL_PAGES } from './quran';

type Bookmark = { surah: number; ayah: number; at: number };
type Plan = { days: number; startedAt: number; pagesRead: number };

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

const EMPTY: Stored = {
  lastRead: { surah: 74, ayah: 3, at: Date.now() },
  bookmarks: [{ surah: 18, ayah: 10, at: Date.now() }],
  favoriteSurahs: [18, 36, 67],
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
  startPlan: (days: number) => void;
  logPages: (pages: number) => void;
  cancelPlan: () => void;
  planDay: number;
  pagesPerDay: number;
  countDhikr: (categoryId: string, dhikrId: string, max: number) => void;
  dhikrCount: (categoryId: string, dhikrId: string) => number;
  categoryProgress: (categoryId: string) => { done: number; total: number };
  toggleFavoriteDhikr: (key: string) => void;
  markTasbih: () => void;
  setReciter: (id: string) => void;
  markDownloaded: (reciter: string, surah: number, downloaded: boolean) => void;
};

const Ctx = createContext<Value | null>(null);

export function DevotionProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Stored>(EMPTY);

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
      .catch(() => {});
  }, []);

  const update = (fn: (prev: Stored) => Stored) =>
    setS((prev) => {
      const base = prev.azkarDay === todayKey() ? prev : { ...prev, azkarDay: todayKey(), azkarCounts: {} };
      const next = fn(base);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });

  const value = useMemo<Value>(() => {
    const planDay = s.plan ? Math.floor((Date.now() - s.plan.startedAt) / 86400000) + 1 : 0;
    const pagesPerDay = s.plan ? Math.ceil(TOTAL_PAGES / s.plan.days) : 0;
    const dhikrCount = (c: string, d: string) => s.azkarCounts[`${c}:${d}`] ?? 0;
    return {
      ...s,
      planDay,
      pagesPerDay,
      setLastRead: (surah, ayah) =>
        update((p) => {
          const d = new Date();
          const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          const days = p.quranDays ?? [];
          return { ...p, lastRead: { surah, ayah, at: Date.now() }, quranDays: days.includes(k) ? days : [...days, k].slice(-400) };
        }),
      toggleBookmark: (surah, ayah) =>
        update((p) => {
          const has = p.bookmarks.some((b) => b.surah === surah && b.ayah === ayah);
          return { ...p, bookmarks: has ? p.bookmarks.filter((b) => !(b.surah === surah && b.ayah === ayah)) : [{ surah, ayah, at: Date.now() }, ...p.bookmarks] };
        }),
      isBookmarked: (surah, ayah) => s.bookmarks.some((b) => b.surah === surah && b.ayah === ayah),
      toggleFavoriteSurah: (n) => update((p) => ({ ...p, favoriteSurahs: p.favoriteSurahs.includes(n) ? p.favoriteSurahs.filter((x) => x !== n) : [...p.favoriteSurahs, n] })),
      startPlan: (days) => update((p) => ({ ...p, plan: { days, startedAt: Date.now(), pagesRead: 0 } })),
      logPages: (pages) => update((p) => (p.plan ? { ...p, plan: { ...p.plan, pagesRead: Math.min(TOTAL_PAGES, p.plan.pagesRead + pages) } } : p)),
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
