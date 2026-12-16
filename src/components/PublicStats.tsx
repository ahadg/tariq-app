// The shared stats on a member's page, and on the preview of your own.
import { View } from 'react-native';
import { colors, radius } from '@/theme/tokens';
import { Flame } from './Streaks';
import { Icon, type IconName, Row, T } from './ui';

type Tile = { share: string; stat: string; label: string; sub: string; icon: IconName; color: string; streak?: boolean };
const TILES: Tile[] = [
  { share: 'prayer', stat: 'prayerStreak', label: 'Prayer streak', sub: 'days with all five', icon: 'mosque', color: '#F5C869', streak: true },
  { share: 'tahajjud', stat: 'tahajjudStreak', label: 'Tahajjud', sub: 'nights in a row', icon: 'moon-waning-crescent', color: '#A78BFA', streak: true },
  { share: 'tasbih', stat: 'tasbihStreak', label: 'Tasbih', sub: 'day streak', icon: 'fingerprint', color: '#4EDEA3', streak: true },
  { share: 'quran', stat: 'quranStreak', label: 'Quran', sub: 'day streak', icon: 'book-open-page-variant', color: '#60A5FA', streak: true },
  { share: 'deeds', stat: 'deedsThisWeek', label: 'Deeds this week', sub: 'sunnah deeds logged', icon: 'key-variant', color: '#F472B6' },
];

/** Only what is shared. `empty` shows instead when there is nothing. */
export function PublicStats({ shares, stats, empty }: { shares: Record<string, boolean>; stats: Record<string, number>; empty: string }) {
  const tiles = TILES.filter((t) => shares[t.share] && stats[t.stat] != null);
  if (!tiles.length) {
    return (
      <Row gap={6}>
        <Icon name="eye-off-outline" size={14} color={colors.textFaint} />
        <T v="bodySm" color={colors.textFaint}>{empty}</T>
      </Row>
    );
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
      {tiles.map((t) => (
        <View key={t.stat} style={{ width: '48.5%', borderRadius: radius.lg, borderWidth: 1, borderColor: `${t.color}55`, backgroundColor: `${t.color}12`, padding: 12, gap: 4 }}>
          <Row gap={6}>
            <Icon name={t.icon} size={16} color={t.color} />
            <T v="labelXs" color={t.color}>{t.label}</T>
          </Row>
          <Row gap={4}>
            {t.streak ? <Flame size={20} active={stats[t.stat] > 0} /> : null}
            <T v="headlineMd">{stats[t.stat].toLocaleString()}</T>
          </Row>
          <T v="bodySm" color={colors.textMuted}>{t.sub}</T>
        </View>
      ))}
    </View>
  );
}
