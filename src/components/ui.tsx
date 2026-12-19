import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTabBarInset } from './tabBarInset';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { fmtMinutes, fmtTime, useClockFormat } from '@/lib/timeFormat';
import { colors, fonts, radius, space, type } from '@/theme/tokens';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}

/* ---------- Layout ---------- */

export function Screen({ children, scroll = true, padded = true, transparent = false, fill = false }: { /** stretch short content to the bottom of the screen */ fill?: boolean; children: ReactNode; scroll?: boolean; padded?: boolean; /** let an animated background behind the screen show through */ transparent?: boolean }) {
  const insets = useSafeAreaInsets();
  const barInset = useTabBarInset();
  const content = padded ? { paddingHorizontal: space.margin, paddingBottom: space.xl + 16 + barInset } : undefined;
  return (
    <View style={{ flex: 1, backgroundColor: transparent ? 'transparent' : colors.void }}>
      {transparent ? null : (
        <LinearGradient
          colors={['#101B31', colors.void, colors.void]}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
      )}
      {scroll ? (
        // Android draws behind the keyboard and does not shrink the screen by itself; iOS uses the insets below.
        <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'android'} style={{ flex: 1 }}>
          <ScrollView
            // Typing fields stay above the keyboard, and buttons work on the first tap while it is open.
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[{ paddingTop: insets.top + 4, gap: space.md }, content, fill && { flexGrow: 1, paddingBottom: space.md + barInset }]}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[{ flex: 1, paddingTop: insets.top + 4 }, content]}>{children}</View>
      )}
    </View>
  );
}

export function Row({ children, gap = space.sm, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

/* ---------- Header ---------- */

type HeaderProps = {
  subtitle: string;
  back?: boolean;
  /** custom back action (default: go back, or home) */
  onBack?: () => void;
  left?: ReactNode;
  right?: ReactNode;
};

export function AppHeader({ subtitle, back, onBack, left, right }: HeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerSide}>
        {back ? (
          <IconButton icon="chevron-left" label="Back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} />
        ) : (
          left ?? null
        )}
      </View>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text numberOfLines={1} style={[type.headlineSm, { color: colors.text }]}>{subtitle}</Text>
      </View>
      <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>{right ?? <IconButton icon="weather-night" />}</View>
    </View>
  );
}

export function IconButton({ icon, onPress, color = colors.text, label }: { icon: IconName; onPress?: () => void; color?: string; label?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={20} color={color} />
    </Pressable>
  );
}

/* ---------- Surfaces ---------- */

type CardVariant = 'glass' | 'raised' | 'gold' | 'emerald' | 'ember';

export function Card({
  children,
  variant = 'glass',
  style,
  onPress,
}: {
  children: ReactNode;
  variant?: CardVariant;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const v = cardVariants[variant];
  const body = <View style={[styles.card, v, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: StyleSheet.flatten(style)?.flex }, pressed && { opacity: 0.85 }]}>
      {body}
    </Pressable>
  );
}

const cardVariants: Record<CardVariant, ViewStyle> = {
  glass: { backgroundColor: colors.glass1, borderColor: colors.glassStroke },
  raised: { backgroundColor: colors.glass2, borderColor: colors.glassStrokeStrong },
  gold: { backgroundColor: colors.glass2, borderColor: colors.goldStroke },
  emerald: { backgroundColor: colors.glass2, borderColor: colors.emeraldStroke },
  ember: { backgroundColor: colors.emberSoft, borderColor: colors.emberStroke },
};

export function Inset({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.inset, style]}>{children}</View>;
}

/* ---------- Text ---------- */

export function T({
  children,
  v = 'bodyMd',
  color = colors.text,
  style,
  numberOfLines,
  fit,
}: {
  children: ReactNode;
  v?: keyof typeof type;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  /** One line, shrinking the text a little if it doesn't fit (for times in narrow columns). */
  fit?: boolean;
}) {
  return (
    <Text numberOfLines={fit ? 1 : numberOfLines} adjustsFontSizeToFit={fit} minimumFontScale={fit ? 0.7 : undefined} style={[type[v], { color }, style, v === 'arabic' ? roomForArabic(style) : null]}>
      {children}
    </Text>
  );
}

/** iPhones cut the tops off Arabic letters and their marks when a line is shorter than about 1.8 times the text size. */
function roomForArabic(style: StyleProp<TextStyle>) {
  const { fontSize, lineHeight } = { ...type.arabic, ...StyleSheet.flatten(style) };
  return { lineHeight: Math.max(lineHeight, Math.round(fontSize * 1.8)) };
}

/**
 * A clock time ("HH:MM") in the chosen format, always on one line. In 12-hour
 * format AM/PM is set smaller, so "12:08 PM" fits where "05:12" does.
 */
export function ClockTime({ time, minutes, v = 'bodyMd', color = colors.text, style }: { time?: string; minutes?: number; v?: keyof typeof type; color?: string; style?: StyleProp<TextStyle> }) {
  const h12 = useClockFormat((c) => c.h12);
  const text = minutes != null ? fmtMinutes(minutes, h12) : fmtTime(time, h12);
  const [clock, suffix] = text.split(' ');
  const size = StyleSheet.flatten([type[v], style])?.fontSize ?? 15;
  return (
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[type[v], { color, fontVariant: ['tabular-nums'] }, style]}>
      {clock}
      {suffix ? <Text style={{ fontSize: Math.round(size * 0.68), letterSpacing: 0 }}> {suffix}</Text> : null}
    </Text>
  );
}

export function SectionHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
      <View style={{ flex: 1 }}>
        <T v="headlineSm">{title}</T>
        {subtitle ? <T v="bodySm" color={colors.textMuted}>{subtitle}</T> : null}
      </View>
      {right}
    </Row>
  );
}

export function Quote({ text, source }: { text: string; source?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <T v="quote" color={colors.textMuted}>“{text}”</T>
      {source ? <T v="labelXs" color={colors.gold}>— {source}</T> : null}
    </View>
  );
}

/* ---------- Pills ---------- */

type PillTone = 'gold' | 'emerald' | 'ember' | 'neutral';

const pillTones: Record<PillTone, { bg: string; border: string; fg: string }> = {
  gold: { bg: colors.goldSoft, border: colors.goldStroke, fg: colors.gold },
  emerald: { bg: colors.emeraldSoft, border: colors.emeraldStroke, fg: colors.emeraldBright },
  ember: { bg: colors.emberSoft, border: colors.emberStroke, fg: colors.ember },
  neutral: { bg: 'rgba(255,255,255,0.06)', border: colors.glassStrokeStrong, fg: colors.textMuted },
};

export function Pill({ label, tone = 'neutral', icon, center }: { label: string; tone?: PillTone; icon?: IconName; center?: boolean }) {
  const t = pillTones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg, borderColor: t.border }, center && { alignSelf: 'center' }]}>
      {icon ? <Icon name={icon} size={12} color={t.fg} /> : null}
      <Text style={[type.labelXs, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active ? { backgroundColor: colors.gold, borderColor: colors.gold } : null]}
    >
      <Text style={[type.labelMd, { color: active ? colors.onGold : colors.textMuted }]}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Buttons ---------- */

export function GoldButton({ label, icon, onPress, style, disabled }: { label: string; icon?: IconName; onPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [{ opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, style]}>
      <LinearGradient colors={[colors.goldBright, colors.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.goldButton}>
        {icon ? <Icon name={icon} size={18} color={colors.onGold} /> : null}
        <Text style={[type.bodyMd, { fontFamily: fonts.semibold, color: colors.onGold, textAlign: 'center' }]}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

export function GhostButton({
  label,
  icon,
  onPress,
  tone = 'neutral',
  style,
}: {
  label: string;
  icon?: IconName;
  onPress?: () => void;
  tone?: PillTone;
  style?: StyleProp<ViewStyle>;
}) {
  const t = pillTones[tone];
  const fg = tone === 'neutral' ? colors.text : t.fg;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.ghostButton, { backgroundColor: t.bg, borderColor: t.border, opacity: pressed ? 0.7 : 1 }, style]}
    >
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <Text style={[type.labelMd, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Progress ---------- */

export function ProgressBar({ value, tone = 'gold', height = 6 }: { value: number; tone?: 'gold' | 'emerald' | 'mixed'; height?: number }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const gradient: [string, string] =
    tone === 'emerald' ? [colors.emerald, colors.emeraldBright] : tone === 'mixed' ? [colors.gold, colors.emeraldBright] : [colors.goldDim, colors.goldBright];
  return (
    <View style={{ height, borderRadius: height, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${pct}%`, height: '100%' }} />
    </View>
  );
}

export function Ring({
  size = 180,
  stroke = 12,
  value,
  children,
}: {
  size?: number;
  stroke?: number;
  value: number;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.gold} />
            <Stop offset="1" stopColor={colors.emeraldBright} />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        {v > 0 && <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c * v} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />}
      </Svg>
      {children}
    </View>
  );
}

export function Stat({ label, value, caption, icon, tone = 'gold' }: { label: string; value: string; caption?: string; icon?: IconName; tone?: 'gold' | 'emerald' }) {
  const c = tone === 'gold' ? colors.gold : colors.emeraldBright;
  return (
    <Card style={{ flex: 1, gap: 6 }}>
      <Row gap={6}>
        {icon ? <Icon name={icon} size={14} color={c} /> : null}
        <T v="labelXs" color={c}>{label}</T>
      </Row>
      <T v="headlineLg">{value}</T>
      {caption ? <T v="bodySm" color={colors.textMuted}>{caption}</T> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.sm },
  headerSide: { width: 72 },
  logo: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 36, color: colors.gold },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.glassStroke,
  },
  card: { borderRadius: radius.xl, borderWidth: 1, padding: space.md + 2, gap: space.sm },
  inset: { backgroundColor: colors.recessed, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, padding: space.md, gap: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, alignSelf: 'flex-start' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: 'rgba(255,255,255,0.04)' },
  goldButton: { height: 50, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: space.md },
  ghostButton: { minHeight: 42, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12 },
});
