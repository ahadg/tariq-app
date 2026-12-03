// Mock community data + in-memory state for posts, nearby friends and messages.
// Replace with a backend (Supabase/Firebase…) later; screens only use `useSocial()`.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const SOCIAL_KEY = 'tariq.social.v1';

export type ShareKey = 'prayer' | 'tahajjud' | 'tasbih' | 'quran' | 'deeds' | 'distance';

export type PublicStats = {
  prayerStreak: number;
  tahajjudStreak: number;
  tasbihStreak: number;
  tasbihTotal: number;
  quranStreak: number;
  quranJuz: number;
  deedsThisWeek: number;
};

export type Person = {
  id: string;
  name: string;
  station: string;
  distanceKm: number;
  online: boolean;
  status: string;
  mutual: number;
  isFriend: boolean;
  interests: string[];
  stats: PublicStats;
  /** what this person has chosen to share publicly */
  shares: Record<ShareKey, boolean>;
};

const ALL_SHARED: Record<ShareKey, boolean> = { prayer: true, tahajjud: true, tasbih: true, quran: true, deeds: true, distance: true };

// SAMPLE people until the community backend exists.
export const PEOPLE: Person[] = [
  { id: 'zayd', name: 'Zayd Al-Ansari', station: 'Steadfast Traveler', distanceKm: 0.4, online: true, status: 'Praying Asr at Masjid An-Nur', mutual: 12, isFriend: true, interests: ['Fajr buddy', 'Masjid regular', 'Tahajjud'], stats: { prayerStreak: 30, tahajjudStreak: 9, tasbihStreak: 41, tasbihTotal: 48200, quranStreak: 12, quranJuz: 18, deedsThisWeek: 23 }, shares: ALL_SHARED },
  { id: 'maryam', name: 'Maryam Bint Tariq', station: 'Seeker of Sakinah', distanceKm: 0.9, online: true, status: 'Reading Surah Al-Kahf', mutual: 8, isFriend: true, interests: ['Quran', 'Tahajjud', 'Fasting'], stats: { prayerStreak: 64, tahajjudStreak: 21, tasbihStreak: 18, tasbihTotal: 61500, quranStreak: 40, quranJuz: 27, deedsThisWeek: 31 }, shares: { ...ALL_SHARED, distance: false } },
  { id: 'ibrahim', name: 'Ibrahim Nu’man', station: 'Humble Servant', distanceKm: 1.6, online: false, status: 'Fasting today (Thursday)', mutual: 5, isFriend: true, interests: ['Charity', 'Fasting'], stats: { prayerStreak: 14, tahajjudStreak: 2, tasbihStreak: 7, tasbihTotal: 12900, quranStreak: 3, quranJuz: 6, deedsThisWeek: 17 }, shares: { ...ALL_SHARED, tahajjud: false } },
  { id: 'yusuf', name: 'Yusuf Rahman', station: 'Dawn Guardian', distanceKm: 2.3, online: true, status: 'Looking for a Fajr buddy', mutual: 3, isFriend: false, interests: ['Fajr buddy', 'Quran'], stats: { prayerStreak: 22, tahajjudStreak: 0, tasbihStreak: 5, tasbihTotal: 4300, quranStreak: 9, quranJuz: 4, deedsThisWeek: 11 }, shares: ALL_SHARED },
  { id: 'aisha', name: 'Aisha Kareem', station: 'Quran Companion', distanceKm: 3.1, online: false, status: 'Hifz: Juz 12', mutual: 2, isFriend: false, interests: ['Quran', 'Hifz', 'Study circle'], stats: { prayerStreak: 45, tahajjudStreak: 6, tasbihStreak: 12, tasbihTotal: 20100, quranStreak: 88, quranJuz: 12, deedsThisWeek: 19 }, shares: { ...ALL_SHARED, distance: false } },
  { id: 'omar', name: 'Omar Siddiqui', station: 'Charity Walker', distanceKm: 4.8, online: true, status: 'Organising Friday food drive', mutual: 6, isFriend: false, interests: ['Charity', 'Volunteering'], stats: { prayerStreak: 9, tahajjudStreak: 1, tasbihStreak: 3, tasbihTotal: 7800, quranStreak: 2, quranJuz: 3, deedsThisWeek: 34 }, shares: ALL_SHARED },
  { id: 'khadija', name: 'Khadija Noor', station: 'Night Vigilant', distanceKm: 6.2, online: false, status: 'Tahajjud streak: 21 nights', mutual: 1, isFriend: false, interests: ['Tahajjud', 'Dhikr'], stats: { prayerStreak: 70, tahajjudStreak: 21, tasbihStreak: 60, tasbihTotal: 90400, quranStreak: 15, quranJuz: 9, deedsThisWeek: 26 }, shares: { ...ALL_SHARED, deeds: false } },
];

export const INTERESTS = ['Fajr buddy', 'Tahajjud', 'Quran', 'Charity', 'Fasting', 'Dhikr', 'Study circle'];

/* ---------- Buddy streaks (Snap-style) ---------- */

export type Buddy = {
  personId: string;
  days: number;
  startedAt: string;
  /** dateKey of the last day you sent light */
  mineLast: string | null;
  /** dateKey of the last day they sent light (simulated until backend) */
  theirsLast: string | null;
};

export const BUDDY_MILESTONES = [
  { days: 3, title: 'Spark', icon: 'fire', color: '#FB923C', noor: 30 },
  { days: 7, title: 'Week of light', icon: 'star-four-points', color: '#F5C869', noor: 70 },
  { days: 14, title: 'Steadfast pair', icon: 'shield-star-outline', color: '#4EDEA3', noor: 150 },
  { days: 30, title: 'Companions of the month', icon: 'moon-waning-crescent', color: '#818CF8', noor: 300 },
  { days: 100, title: 'Brothers & sisters for Allah', icon: 'crown-outline', color: '#F472B6', noor: 1000 },
] as const;

export const nextMilestone = (days: number) => BUDDY_MILESTONES.find((m) => m.days > days);
export const earnedMilestones = (days: number) => BUDDY_MILESTONES.filter((m) => m.days <= days);

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
};

const INITIAL_BUDDIES: Buddy[] = [
  { personId: 'zayd', days: 6, startedAt: '2026-11-26', mineLast: yesterdayKey(), theirsLast: dayKey() },
  { personId: 'maryam', days: 29, startedAt: '2026-11-03', mineLast: yesterdayKey(), theirsLast: yesterdayKey() },
];

export const MOSQUES = [
  { id: 'nur', name: 'Masjid An-Nur', distanceKm: 0.4, next: 'Asr Iqamah 15:55', attending: 14 },
  { id: 'rahma', name: 'Masjid Ar-Rahma', distanceKm: 1.2, next: 'Maghrib Iqamah 18:29', attending: 6 },
];

export type PostKind = 'reflection' | 'dua' | 'milestone';

export type Post = {
  id: string;
  authorId: string;
  author: string;
  kind: PostKind;
  text: string;
  time: string;
  reactions: { ameen: number; jazak: number; mashallah: number };
  comments: number;
  mine?: boolean;
};

const INITIAL_POSTS: Post[] = [
  { id: 'p1', authorId: 'maryam', author: 'Maryam Bint Tariq', kind: 'reflection', text: '“Verily, with hardship comes ease.” (94:6) Read this after Fajr and it carried me through a heavy morning. Whatever you’re carrying today, ease is already written with it.', time: '25m', reactions: { ameen: 4, jazak: 18, mashallah: 9 }, comments: 6 },
  { id: 'p2', authorId: 'zayd', author: 'Zayd Al-Ansari', kind: 'milestone', text: '30 days of Fajr in congregation, alhamdulillah. Started with this app’s Dawn Guardians circle. Who wants to join the next 30?', time: '1h', reactions: { ameen: 2, jazak: 11, mashallah: 41 }, comments: 12 },
  { id: 'p3', authorId: 'yusuf', author: 'Yusuf Rahman', kind: 'dua', text: 'Please make du’a for my mother, she has surgery tomorrow morning. May Allah grant her shifa.', time: '2h', reactions: { ameen: 63, jazak: 3, mashallah: 0 }, comments: 20 },
  { id: 'p4', authorId: 'omar', author: 'Omar Siddiqui', kind: 'reflection', text: 'Friday food drive at Masjid Ar-Rahma after Jumu’ah. Bring dry goods or just your hands. Sadaqah extinguishes sins like water extinguishes fire.', time: '4h', reactions: { ameen: 1, jazak: 22, mashallah: 7 }, comments: 4 },
];

export type Message = { id: string; from: 'me' | 'them'; text: string; time: string };
export type Thread = { personId: string; messages: Message[]; unread: number };

const INITIAL_THREADS: Thread[] = [
  { personId: 'zayd', unread: 2, messages: [
    { id: 'm1', from: 'them', text: 'As-salamu alaykum akhi! Did you wake up for Qiyam?', time: '05:40' },
    { id: 'm2', from: 'them', text: 'Meeting at An-Nur for Asr, coming?', time: '15:20' },
  ] },
  { personId: 'maryam', unread: 0, messages: [
    { id: 'm3', from: 'me', text: 'JazakAllahu khayran for the reminder about Al-Kahf!', time: 'Fri' },
    { id: 'm4', from: 'them', text: 'Wa iyyakum. Don’t forget salawat today too ✨', time: 'Fri' },
  ] },
  { personId: 'ibrahim', unread: 1, messages: [
    { id: 'm5', from: 'them', text: 'Are you fasting Thursday? Let’s break fast together.', time: 'Wed' },
  ] },
];

type SocialValue = {
  buddies: Buddy[];
  myShares: Record<ShareKey, boolean>;
  setShare: (k: ShareKey, v: boolean) => void;
  startBuddy: (personId: string) => void;
  sendLight: (personId: string) => { milestone?: (typeof BUDDY_MILESTONES)[number] };
  buddyFor: (personId: string) => Buddy | undefined;
  posts: Post[];
  threads: Thread[];
  people: Person[];
  postedToday: boolean;
  addPost: (kind: PostKind, text: string) => void;
  react: (postId: string, key: keyof Post['reactions']) => void;
  sendMessage: (personId: string, text: string) => void;
  markRead: (personId: string) => void;
  addFriend: (personId: string) => void;
  person: (id: string) => Person | undefined;
};

const Ctx = createContext<SocialValue | null>(null);

const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function SocialProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState(INITIAL_POSTS);
  const [threads, setThreads] = useState(INITIAL_THREADS);
  const [people, setPeople] = useState(PEOPLE);
  const [reacted, setReacted] = useState<Record<string, boolean>>({});
  const [buddies, setBuddies] = useState<Buddy[]>(INITIAL_BUDDIES);
  const [myShares, setMyShares] = useState<Record<ShareKey, boolean>>({ prayer: true, tahajjud: true, tasbih: true, quran: true, deeds: false, distance: true });

  useEffect(() => {
    AsyncStorage.getItem(SOCIAL_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (saved.buddies) setBuddies(saved.buddies);
        if (saved.myShares) setMyShares(saved.myShares);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(SOCIAL_KEY, JSON.stringify({ buddies, myShares })).catch(() => {});
  }, [buddies, myShares]);

  const value = useMemo<SocialValue>(
    () => ({
      buddies,
      myShares,
      setShare: (k, v) => setMyShares((m) => ({ ...m, [k]: v })),
      startBuddy: (personId) =>
        setBuddies((bs) => (bs.some((b) => b.personId === personId) ? bs : [...bs, { personId, days: 0, startedAt: dayKey(), mineLast: null, theirsLast: dayKey() }])),
      sendLight: (personId) => {
        const b = buddies.find((x) => x.personId === personId);
        if (!b || b.mineLast === dayKey()) return {};
        // The streak grows on days you both send light. Missing a day resets it.
        const continuing = b.mineLast === yesterdayKey() || b.days === 0;
        const days = continuing ? b.days + 1 : 1;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setBuddies((bs) => bs.map((x) => (x.personId === personId ? { ...x, days, mineLast: dayKey() } : x)));
        return { milestone: BUDDY_MILESTONES.find((m) => m.days === days) };
      },
      buddyFor: (personId) => buddies.find((b) => b.personId === personId),
      posts,
      threads,
      people,
      postedToday: posts.some((p) => p.mine),
      addPost: (kind, text) =>
        setPosts((p) => [
          { id: `p${Date.now()}`, authorId: 'me', author: 'You', kind, text, time: 'now', reactions: { ameen: 0, jazak: 0, mashallah: 0 }, comments: 0, mine: true },
          ...p,
        ]),
      react: (postId, key) => {
        const k = `${postId}:${key}`;
        const delta = reacted[k] ? -1 : 1;
        setReacted((r) => ({ ...r, [k]: !r[k] }));
        setPosts((p) => p.map((x) => (x.id === postId ? { ...x, reactions: { ...x.reactions, [key]: x.reactions[key] + delta } } : x)));
      },
      sendMessage: (personId, text) =>
        setThreads((ts) => {
          const msg: Message = { id: `m${Date.now()}`, from: 'me', text, time: nowTime() };
          const exists = ts.find((t) => t.personId === personId);
          const updated = exists
            ? ts.map((t) => (t.personId === personId ? { ...t, messages: [...t.messages, msg] } : t))
            : [...ts, { personId, unread: 0, messages: [msg] }];
          // Most recent conversation first.
          return [updated.find((t) => t.personId === personId)!, ...updated.filter((t) => t.personId !== personId)];
        }),
      markRead: (personId) => setThreads((ts) => ts.map((t) => (t.personId === personId ? { ...t, unread: 0 } : t))),
      addFriend: (personId) => setPeople((ps) => ps.map((p) => (p.id === personId ? { ...p, isFriend: true } : p))),
      person: (id) => people.find((p) => p.id === id),
    }),
    [posts, threads, people, reacted, buddies, myShares],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSocial() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSocial must be used inside SocialProvider');
  return ctx;
}
