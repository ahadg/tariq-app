// Design tokens taken from the Stitch "Tariq – The Road to Jannah" DESIGN.md.

export const colors = {
  void: '#070B14',
  background: '#0B1120',
  surface: '#0D1527',
  glass1: 'rgba(13, 21, 39, 0.55)',
  glass2: 'rgba(16, 27, 49, 0.72)',
  glassStroke: 'rgba(248, 250, 252, 0.08)',
  glassStrokeStrong: 'rgba(255, 255, 255, 0.12)',
  recessed: 'rgba(7, 11, 20, 0.6)',

  gold: '#F5C869',
  goldBright: '#FFD56B',
  goldDim: '#EDC062',
  goldSoft: 'rgba(245, 200, 105, 0.15)',
  goldStroke: 'rgba(245, 200, 105, 0.35)',
  onGold: '#070B14',

  emerald: '#10B981',
  emeraldBright: '#4EDEA3',
  emeraldSoft: 'rgba(16, 185, 129, 0.15)',
  emeraldStroke: 'rgba(16, 185, 129, 0.4)',

  ember: '#EF4444',
  emberSoft: 'rgba(69, 10, 10, 0.45)',
  emberStroke: 'rgba(239, 68, 68, 0.3)',

  text: '#F8FAFC',
  textMuted: 'rgba(248, 250, 252, 0.62)',
  textFaint: 'rgba(248, 250, 252, 0.4)',
  sand: '#D1C5B2',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 999 };

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, margin: 20 };

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  italic: 'PlusJakartaSans_400Regular_Italic',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  serif: 'NotoSerif_400Regular',
  serifItalic: 'NotoSerif_400Regular_Italic',
  /** Supports the Uthmani script's small high marks used in the Quran text. */
  quran: 'AmiriQuran_400Regular',
};

export const type = {
  displayHero: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 48, letterSpacing: -1.2 },
  headlineLg: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 32, letterSpacing: -0.5 },
  headlineMd: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  headlineSm: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  bodyLg: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 24 },
  bodyMd: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodySm: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  labelMd: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
  labelXs: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 12, letterSpacing: 0.8, textTransform: 'uppercase' as const },
  arabic: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 40 },
  quran: { fontFamily: fonts.quran, fontSize: 28, lineHeight: 56 },
  quote: { fontFamily: fonts.serifItalic, fontSize: 15, lineHeight: 22 },
};
