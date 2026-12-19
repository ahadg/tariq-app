// First-launch onboarding: a few quiet pages showing what Tariq offers, then
// sign-in. Shown once per phone (see data/onboarding.ts and the Stack.Protected
// groups in _layout). Each page has its own small illustration built from the
// app's palette; they fade and drift in as you swipe.
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, type ScrollViewInstance, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { PLUS_ON_SALE } from '@/config';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BreathingOrb, Stars } from '@/components/Ambient';
import { LogoMark } from '@/components/Logo';
import { GoldButton, Icon, type IconName, T } from '@/components/ui';
import { useOnboarding } from '@/data/onboarding';
import { colors, fonts, radius } from '@/theme/tokens';

type Accent = 'gold' | 'emerald';
const tint = (a: Accent) => (a === 'gold' ? colors.gold : colors.emeraldBright);
const soft = (a: Accent) => (a === 'gold' ? colors.goldSoft : colors.emeraldSoft);
const stroke = (a: Accent) => (a === 'gold' ? colors.goldStroke : colors.emeraldStroke);

/* ---------- Illustration pieces ---------- */

/** Concentric hairline rings with a glowing gradient disc in the middle. */
function Halo({ accent, icon, size = 120, children }: { accent: Accent; icon?: IconName; size?: number; children?: ReactNode }) {
  const c = tint(accent);
  return (
    <View style={{ width: 280, height: 280, alignItems: 'center', justifyContent: 'center' }}>
      {[280, 216, 160].map((d, i) => (
        <View key={d} style={{ position: 'absolute', width: d, height: d, borderRadius: d / 2, borderWidth: 1, borderColor: stroke(accent), opacity: 0.25 + i * 0.2 }} />
      ))}
      <View style={{ position: 'absolute', width: size * 1.6, height: size * 1.6, borderRadius: size, backgroundColor: c, opacity: 0.08 }} />
      <LinearGradient
        colors={accent === 'gold' ? ['rgba(255,213,107,0.28)', 'rgba(245,200,105,0.06)'] : ['rgba(78,222,163,0.28)', 'rgba(16,185,129,0.06)']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: stroke(accent), alignItems: 'center', justifyContent: 'center' }}
      >
        {children ?? (icon ? <Icon name={icon} size={size * 0.42} color={c} /> : null)}
      </LinearGradient>
    </View>
  );
}

/** A small glass chip floating around the halo. */
function Float({ top, left, right, bottom, icon, label, accent = 'gold' }: { top?: number; left?: number; right?: number; bottom?: number; icon?: IconName; label: string; accent?: Accent }) {
  return (
    <View style={{ position: 'absolute', top, left, right, bottom, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 11, borderRadius: radius.full, borderWidth: 1, borderColor: stroke(accent), backgroundColor: 'rgba(13,21,39,0.88)' }}>
      {icon ? <Icon name={icon} size={13} color={tint(accent)} /> : null}
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.text }}>{label}</Text>
    </View>
  );
}

function Stage({ children }: { children: ReactNode }) {
  return <View style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

/* ---------- Pages ---------- */

type Page = { key: string; accent: Accent; kicker: string; title: string; body: string; art: ReactNode };

const PAGES: Page[] = [
  {
    key: 'welcome',
    accent: 'gold',
    kicker: 'Assalamu alaikum',
    title: 'Your road to Jannah,\none step at a time',
    body: 'Tariq brings your prayers, Quran, dhikr and the friends who walk with you into one calm place.',
    art: (
      <Stage>
        <BreathingOrb colors={['rgba(255,213,107,0.35)', 'rgba(245,200,105,0.05)']} size={190} period={4500}>
          <View style={{ shadowColor: colors.gold, shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } }}>
            <LogoMark size={104} />
          </View>
        </BreathingOrb>
        <Text style={{ position: 'absolute', bottom: 4, fontFamily: fonts.quran, fontSize: 30, color: colors.gold, opacity: 0.9 }}>طَرِيق</Text>
      </Stage>
    ),
  },
  {
    key: 'prayer',
    accent: 'gold',
    kicker: 'Salah & Adhan',
    title: 'Never miss\na prayer',
    body: 'Accurate times for where you are, the Adhan when it’s time, and the Qibla always a glance away.',
    art: (
      <Stage>
        <Halo accent="gold" icon="mosque" />
        <Float top={30} left={6} icon="weather-sunset-up" label="Fajr  5:12" />
        <Float top={78} right={0} icon="white-balance-sunny" label="Dhuhr" />
        <Float bottom={70} left={0} icon="volume-high" label="Adhan on" accent="emerald" />
        <Float bottom={24} right={14} icon="compass-outline" label="Qibla 118°" />
      </Stage>
    ),
  },
  {
    key: 'wake',
    accent: 'emerald',
    kicker: 'Fajr & Tahajjud alarms',
    title: 'Actually wake\nup for Fajr',
    body: 'The alarm only stops once you’ve done a small task: type a line, shake your phone, solve a sum or trace a pattern. Keep your Fajr wake streak going.',
    art: (
      <Stage>
        <Halo accent="emerald" icon="alarm" />
        <Float top={22} left={4} icon="keyboard-outline" label="Type a line" accent="emerald" />
        <Float top={70} right={0} icon="cellphone-sound" label="Shake" accent="emerald" />
        <Float bottom={78} left={0} icon="calculator-variant-outline" label="7 + 8 = ?" accent="emerald" />
        <Float bottom={78} right={6} icon="gesture-swipe" label="Pattern" accent="emerald" />
        <Float bottom={18} left={70} icon="fire" label="Fajr streak 12" />
      </Stage>
    ),
  },
  {
    key: 'quran',
    accent: 'emerald',
    kicker: 'The Quran',
    title: 'Read it. Hear it.\nUnderstand it.',
    body: 'Beautiful recitations from your favourite reciters, word-by-word meanings, and khatam plans that fit your day.',
    art: (
      <Stage>
        <Halo accent="emerald" size={0}>{null}</Halo>
        <View style={{ position: 'absolute', alignItems: 'center', gap: 14 }}>
          <Text style={{ fontFamily: fonts.quran, fontSize: 30, lineHeight: 60, color: colors.text, textAlign: 'center' }}>بِسْمِ ٱللَّهِ</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              ['ٱللَّهِ', 'Allah'],
              ['بِسْمِ', 'In the name'],
            ].map(([ar, en]) => (
              <View key={en} style={{ alignItems: 'center', gap: 2, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.emeraldStroke, backgroundColor: colors.emeraldSoft }}>
                <Text style={{ fontFamily: fonts.quran, fontSize: 18, lineHeight: 34, color: colors.emeraldBright }}>{ar}</Text>
                <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted }}>{en}</Text>
              </View>
            ))}
          </View>
        </View>
        <Float top={22} right={10} icon="headphones" label="Reciters" accent="emerald" />
        <Float bottom={20} left={14} icon="book-check-outline" label="Khatam plan" accent="emerald" />
      </Stage>
    ),
  },
  {
    key: 'sakina',
    accent: 'emerald',
    kicker: 'Sakinah & Dhikr',
    title: 'Find your calm',
    body: 'Soothing Sakinah audio, morning and evening azkar, and a tasbih that counts with you.',
    art: (
      <Stage>
        <BreathingOrb colors={['rgba(78,222,163,0.32)', 'rgba(16,185,129,0.04)']} size={170} period={5000}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 46, color: colors.text, letterSpacing: -1 }}>33</Text>
          <Text style={{ fontFamily: fonts.serifItalic, fontSize: 14, color: colors.emeraldBright }}>SubhanAllah</Text>
        </BreathingOrb>
        <Float top={26} left={12} icon="weather-sunset" label="Evening azkar" accent="emerald" />
        <Float bottom={26} right={8} icon="waveform" label="Sakinah" accent="emerald" />
      </Stage>
    ),
  },
  {
    key: 'growth',
    accent: 'gold',
    kicker: 'Goals & Tahajjud',
    title: 'Grow, night\nby night',
    body: 'Set gentle goals, wake for Tahajjud with a soft alarm, and watch your journey rise.',
    art: (
      <Stage>
        <Halo accent="gold" icon="moon-waning-crescent" />
        <Float top={34} right={4} icon="alarm" label="Tahajjud 3:40" />
        <Float top={110} left={0} icon="target" label="Daily page" accent="emerald" />
        <Float bottom={30} left={40} icon="fire" label="7 day goal" />
      </Stage>
    ),
  },
  {
    key: 'friends',
    accent: 'gold',
    kicker: 'Together',
    title: 'Walk the road\nwith friends',
    body: 'Keep streaks alive together, nudge each other at the right moment, and share the journey in chat.',
    art: (
      <Stage>
        <Halo accent="gold" size={0}>{null}</Halo>
        <View style={{ position: 'absolute', flexDirection: 'row', alignItems: 'center' }}>
          <Avatar letter="A" accent="emerald" />
          <View style={{ width: 92, alignItems: 'center', gap: 2 }}>
            <View style={{ position: 'absolute', top: 30, left: 0, right: 0, height: 1, backgroundColor: colors.goldStroke }} />
            <View style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.void, borderWidth: 1, borderColor: colors.goldStroke }}>
              <Icon name="fire" size={34} color={colors.goldBright} />
            </View>
            <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.gold }}>41</Text>
            <Text style={{ fontFamily: fonts.medium, fontSize: 10, color: colors.textMuted, letterSpacing: 0.8 }}>DAYS</Text>
          </View>
          <Avatar letter="Z" accent="gold" />
        </View>
        <Float top={30} left={20} icon="chat-processing-outline" label="Ma sha Allah!" accent="emerald" />
        <Float bottom={26} right={16} icon="check-decagram" label="Both prayed Fajr" />
      </Stage>
    ),
  },
  {
    key: 'begin',
    accent: 'gold',
    kicker: PLUS_ON_SALE ? 'Tariq+' : 'Welcome',
    title: 'Begin your\njourney',
    body: PLUS_ON_SALE
      ? 'Start free. When you’re ready, Tariq+ adds friend streaks, chat, more goals, Tahajjud and the Gates of Jannah.'
      : 'Friend streaks, chat, goals, Tahajjud and the Gates of Jannah are all here. Create your account to start.',
    art: (
      <Stage>
        <Halo accent="gold" size={130}>
          <LogoMark size={70} />
        </Halo>
        <Float top={36} left={6} icon={PLUS_ON_SALE ? 'crown-outline' : 'moon-waning-crescent'} label={PLUS_ON_SALE ? 'Tariq+' : 'Tahajjud'} />
        <Float bottom={34} right={4} icon="account-group-outline" label="Friends" accent="emerald" />
      </Stage>
    ),
  },
];

function Avatar({ letter, accent }: { letter: string; accent: Accent }) {
  return (
    <View style={{ width: 72, height: 72, borderRadius: 36, padding: 2, borderWidth: 1.5, borderColor: tint(accent) }}>
      <LinearGradient colors={[soft(accent), 'rgba(13,21,39,0.9)']} style={{ flex: 1, borderRadius: 34, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 24, color: tint(accent) }}>{letter}</Text>
      </LinearGradient>
    </View>
  );
}

/* ---------- Screen ---------- */

export default function Onboarding() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const finish = useOnboarding((o) => o.finish);
  const continueAsGuest = useOnboarding((o) => o.continueAsGuest);
  const scrollX = useRef(new Animated.Value(0)).current;
  const scroller = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const last = index === PAGES.length - 1;
  const compact = height < 720;

  const goTo = (i: number) => {
    scroller.current?.scrollTo({ x: i * width, animated: true });
    indexRef.current = i;
    setIndex(i);
  };
  const done = (mode: 'signup' | 'signin') => {
    Haptics.selectionAsync().catch(() => {});
    // Marking it seen swaps this screen for sign-in (see the guards in _layout).
    finish(mode);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.void }}>
      <LinearGradient colors={['#101B31', colors.void, colors.void]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      {/* Each page tints the sky a little: gold or emerald, cross-fading as you swipe. */}
      {PAGES.map((p, i) => (
        <Animated.View
          key={p.key}
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { opacity: scrollX.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange: [0, 1, 0], extrapolate: 'clamp' }) },
          ]}
        >
          <LinearGradient colors={[p.accent === 'gold' ? 'rgba(245,200,105,0.13)' : 'rgba(16,185,129,0.14)', 'transparent']} locations={[0, 0.6]} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ))}
      <Stars count={30} />

      {/* Top bar: brand + skip */}
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, height: insets.top + 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 15, letterSpacing: 3, color: colors.gold }}>TARIQ</Text>
        {last ? null : (
          <Pressable accessibilityRole="button" onPress={() => goTo(PAGES.length - 1)} hitSlop={12} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: colors.glass1 })}>
            <T v="labelMd" color={colors.textMuted}>Skip</T>
          </Pressable>
        )}
      </View>

      <Animated.ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: Platform.OS !== 'web',
          listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / width);
            if (i !== indexRef.current && i >= 0 && i < PAGES.length) {
              indexRef.current = i;
              setIndex(i);
              Haptics.selectionAsync().catch(() => {});
            }
          },
        })}
        style={{ flex: 1 }}
      >
        {PAGES.map((p, i) => {
          const range = [(i - 1) * width, i * width, (i + 1) * width];
          const fade = scrollX.interpolate({ inputRange: range, outputRange: [0, 1, 0], extrapolate: 'clamp' });
          const drift = scrollX.interpolate({ inputRange: range, outputRange: [width * 0.35, 0, -width * 0.35], extrapolate: 'clamp' });
          const lift = scrollX.interpolate({ inputRange: range, outputRange: [24, 0, 24], extrapolate: 'clamp' });
          const scale = scrollX.interpolate({ inputRange: range, outputRange: [0.85, 1, 0.85], extrapolate: 'clamp' });
          return (
            <View key={p.key} style={{ width, flex: 1, paddingHorizontal: 28, justifyContent: 'center' }}>
              <Animated.View style={{ alignItems: 'center', opacity: fade, transform: [{ translateX: drift }, { scale: compact ? Animated.multiply(scale, 0.82) : scale }] }}>
                {p.art}
              </Animated.View>
              <Animated.View style={{ marginTop: compact ? 8 : 28, gap: 12, opacity: fade, transform: [{ translateY: lift }] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 18, height: 1.5, borderRadius: 1, backgroundColor: tint(p.accent) }} />
                  <T v="labelXs" color={tint(p.accent)}>{p.kicker}</T>
                </View>
                <T v="displayHero" style={{ fontSize: compact ? 32 : 36, lineHeight: compact ? 38 : 43 }}>{p.title}</T>
                <T v="bodyLg" color={colors.textMuted} style={{ maxWidth: 360 }}>{p.body}</T>
              </Animated.View>
            </View>
          );
        })}
      </Animated.ScrollView>

      {/* Bottom: progress + actions */}
      <View style={{ paddingHorizontal: 28, paddingBottom: insets.bottom + 20, paddingTop: 12, gap: 18 }}>
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="adjustable" accessibilityLabel={`Page ${index + 1} of ${PAGES.length}`}>
          {PAGES.map((p, i) => (
            <Pressable key={p.key} onPress={() => goTo(i)} hitSlop={6}>
              <View style={{ height: 6, width: i === index ? 26 : 6, borderRadius: 3, backgroundColor: i === index ? tint(PAGES[index].accent) : i < index ? 'rgba(248,250,252,0.35)' : 'rgba(248,250,252,0.14)' }} />
            </Pressable>
          ))}
        </View>
        <View style={{ gap: 12 }}>
          {last ? (
            <GoldButton label="Create my account" icon="arrow-right" onPress={() => done('signup')} />
          ) : (
            <GoldButton label={index === 0 ? 'Show me' : 'Continue'} icon="arrow-right" onPress={() => goTo(index + 1)} />
          )}
          {last ? (
            <Pressable accessibilityRole="button" onPress={continueAsGuest} style={({ pressed }) => ({ alignSelf: 'center', paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
              <T v="bodyMd" color={colors.text} style={{ fontFamily: fonts.semibold }}>Continue without an account</T>
            </Pressable>
          ) : null}
          {/* Always here, so someone setting up a new phone can go straight to sign-in. */}
          <Pressable accessibilityRole="button" onPress={() => done('signin')} style={({ pressed }) => ({ alignSelf: 'center', paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
              <T v="bodyMd" color={colors.textMuted}>
                I already have an account · <T v="bodyMd" color={colors.gold} style={{ fontFamily: fonts.semibold }}>Sign in</T>
              </T>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
