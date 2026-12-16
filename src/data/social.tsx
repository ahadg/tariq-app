// What you share on your public profile, plus the interests and streak badges the
// community screens use. Posts, people, friends and chats come from the server
// (src/server).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const SOCIAL_KEY = 'tariq.social.v1';

export type ShareKey = 'prayer' | 'tahajjud' | 'tasbih' | 'quran' | 'deeds' | 'distance';

export const INTERESTS = ['Fajr buddy', 'Tahajjud', 'Quran', 'Charity', 'Fasting', 'Dhikr', 'Study circle'];

// Milestones are badges only: no points (only Allah knows the reward).
export const BUDDY_MILESTONES = [
  { days: 3, title: 'Spark', icon: 'fire', color: '#FB923C' },
  { days: 7, title: 'Week of light', icon: 'star-four-points', color: '#F5C869' },
  { days: 14, title: 'Steadfast pair', icon: 'shield-star-outline', color: '#4EDEA3' },
  { days: 30, title: 'Companions of the month', icon: 'moon-waning-crescent', color: '#818CF8' },
  { days: 100, title: 'Brothers & sisters for Allah', icon: 'crown-outline', color: '#F472B6' },
] as const;

type SocialValue = {
  myShares: Record<ShareKey, boolean>;
  setShare: (k: ShareKey, v: boolean) => void;
};

const Ctx = createContext<SocialValue | null>(null);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [myShares, setMyShares] = useState<Record<ShareKey, boolean>>({ prayer: true, tahajjud: true, tasbih: true, quran: true, deeds: false, distance: true });

  useEffect(() => {
    AsyncStorage.getItem(SOCIAL_KEY)
      .then((raw) => {
        const saved = raw ? JSON.parse(raw) : null;
        if (saved?.myShares) setMyShares(saved.myShares);
      })
      .catch(() => {});
  }, []);

  const value = useMemo<SocialValue>(
    () => ({
      myShares,
      setShare: (k, v) => {
        const next = { ...myShares, [k]: v };
        setMyShares(next);
        AsyncStorage.setItem(SOCIAL_KEY, JSON.stringify({ myShares: next })).catch(() => {});
      },
    }),
    [myShares],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSocial() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSocial must be used inside SocialProvider');
  return ctx;
}
