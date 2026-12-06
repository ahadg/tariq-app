// Small pieces shared by the Goals screens.
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import type { GoalProgress } from '@/data/goals';
import { useDevotion } from '@/data/DevotionContext';
import { usePrayers } from '@/data/PrayerContext';
import { colors } from '@/theme/tokens';
import { Icon, type IconName } from './ui';

/** What Goals can tick automatically: prayers logged and Quran read in Tariq. */
export function useGoalAuto() {
  const { history } = usePrayers();
  const { quranDays = [] } = useDevotion();
  return { prayers: history as Record<string, string[]>, quranDays };
}

export function GoalIcon({ icon, colors: c, size = 44 }: { icon: IconName; colors: [string, string]; size?: number }) {
  return (
    <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size * 0.52} color={colors.onGold} />
    </LinearGradient>
  );
}

/** One dot per day of the goal. */
export function DayDots({ days, color, size = 10 }: { days: GoalProgress['days']; color: string; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: size * 0.5 }}>
      {days.map((d) => (
        <View
          key={d.key}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: d.state === 'done' ? color : d.state === 'missed' ? 'rgba(251,113,133,0.35)' : 'rgba(255,255,255,0.08)',
            borderWidth: d.state === 'today' ? 1.5 : 0,
            borderColor: color,
          }}
        />
      ))}
    </View>
  );
}
