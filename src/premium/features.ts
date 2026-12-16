// Single source of truth for which parts of the app are free and which are paid.
// To move a feature between tiers, change it here only.

export type Tier = 'free' | 'premium';

export const FEATURES = {
  // Free tab screens
  home: { tier: 'free', title: 'Soul’s Journey' },
  prayer: { tier: 'free', title: 'Prayer' },
  tasbih: { tier: 'free', title: 'Tasbih' },
  profileBasic: { tier: 'free', title: 'Profile' },
  calendar: { tier: 'free', title: 'Hijri calendar & Islamic events' },
  quran: { tier: 'free', title: 'Quran reader, bookmarks & favorites' },
  azkar: { tier: 'free', title: 'Azkar with daily progress' },
  akhirah: { tier: 'free', title: 'Dunya & Akhirah reflections' },
  journey: { tier: 'free', title: 'Journey of the Soul: death, grave, Barzakh, resurrection' },
  sakinah: { tier: 'free', title: 'Sakinah: free tracks & breathing' },
  goals: { tier: 'free', title: 'Goals with daily streaks (one at a time)' },
  learn: { tier: 'free', title: 'Learn: Journey of the Soul, Akhirah, tawbah & istighfar' },

  // Paid (Tariq+) features
  jannah: { tier: 'premium', title: 'Gates of Jannah' },
  tasbihBeads: { tier: 'premium', title: 'All tasbih bead styles' },
  goalsUnlimited: { tier: 'premium', title: 'More than one goal at a time' },
  // The server only lets Tariq+ members into these (PlusGuard in tariq-backend).
  community: { tier: 'premium', title: 'The Ummah: posts, friends and messages' },
  khatamPlan: { tier: 'premium', title: 'Khatam Quran reading plans' },
  sakinahFull: { tier: 'premium', title: 'All Sakinah tracks' },
  tahajjud: { tier: 'premium', title: 'Tahajjud Station' },
  journeyFull: { tier: 'premium', title: 'The full Journey of the Soul & provisions tracker' },
  advancedLedger: { tier: 'premium', title: 'Qada ledger & analytics' },
} as const satisfies Record<string, { tier: Tier; title: string }>;

export type FeatureId = keyof typeof FEATURES;

export const isPremiumFeature = (id: FeatureId) => FEATURES[id].tier === 'premium';

/** Bead styles anyone can use; the rest need Tariq+. */
export const FREE_BEADS = ['olive', 'aqeeq'];
