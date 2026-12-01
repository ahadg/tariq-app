// Surah reader (free). Sample text is bundled for a few short surahs; the
// rest show a placeholder until the full Mushaf source is connected.
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppHeader, Card, GhostButton, Icon, IconButton, Pill, Row, Screen, T } from '@/components/ui';
import { useDevotion } from '@/data/DevotionContext';
import { SAMPLE_TEXT, SURAHS, surahByNumber } from '@/data/quran';
import { colors, fonts, radius, space } from '@/theme/tokens';

const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

export default function SurahReader() {
  const params = useLocalSearchParams<{ surah: string; ayah?: string }>();
  const n = Math.min(114, Math.max(1, Number(params.surah) || 1));
  const s = surahByNumber(n);
  const d = useDevotion();
  const text = SAMPLE_TEXT[n];
  const fav = d.favoriteSurahs.includes(n);

  const go = (to: number) => router.replace({ pathname: '/quran/[surah]', params: { surah: String(to) } });

  return (
    <Screen>
      <AppHeader back subtitle={`Surah ${n}`} right={<IconButton icon={fav ? 'star' : 'star-outline'} color={colors.gold} onPress={() => d.toggleFavoriteSurah(n)} />} />

      <Card variant="gold" style={{ alignItems: 'center', gap: 6 }}>
        <T v="arabic" style={{ fontSize: 34, lineHeight: 48 }} color={colors.goldBright}>سورة {s.ar}</T>
        <T v="headlineMd">{s.name}</T>
        <Row gap={6}>
          <Pill label={s.type} tone={s.type === 'Meccan' ? 'gold' : 'emerald'} />
          <Pill label={`${s.ayahs} ayahs`} tone="neutral" />
          <Pill label={`Juz ${s.juz}`} tone="neutral" />
        </Row>
      </Card>

      {n !== 1 && n !== 9 ? (
        <T v="arabic" color={colors.gold} style={{ textAlign: 'center', fontSize: 26, lineHeight: 40 }}>{BISMILLAH}</T>
      ) : null}

      {text ? (
        text.map((a) => {
          const marked = d.isBookmarked(n, a.n);
          const highlight = params.ayah && Number(params.ayah) === a.n;
          return (
            <Pressable key={a.n} onLongPress={() => d.toggleBookmark(n, a.n)} onPress={() => d.setLastRead(n, a.n)}>
              <View style={{ gap: 10, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colors.glassStroke, backgroundColor: highlight ? colors.goldSoft : 'transparent', borderRadius: highlight ? radius.md : 0, paddingHorizontal: highlight ? 10 : 0 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Pill label={`${n}:${a.n}`} tone="neutral" />
                  <Row gap={14}>
                    <Pressable hitSlop={8} onPress={() => d.toggleBookmark(n, a.n)}>
                      <Icon name={marked ? 'bookmark' : 'bookmark-outline'} size={20} color={marked ? colors.emeraldBright : colors.textMuted} />
                    </Pressable>
                    <Icon name="play-circle-outline" size={20} color={colors.textMuted} />
                  </Row>
                </Row>
                <T v="arabic" style={{ fontSize: 28, lineHeight: 50, textAlign: 'right' }}>
                  {a.ar} <T v="arabic" color={colors.gold} style={{ fontSize: 22 }}>﴿{toArabicDigits(a.n)}﴾</T>
                </T>
                <T v="bodyMd" color={colors.textMuted}>{a.en}</T>
              </View>
            </Pressable>
          );
        })
      ) : (
        <Card style={{ alignItems: 'center', gap: space.sm }}>
          <Icon name="book-open-page-variant-outline" size={32} color={colors.gold} />
          <T v="headlineSm" style={{ textAlign: 'center' }}>Full text coming soon</T>
          <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
            This preview bundles Al-Fatihah, Al-Asr, Al-Kawthar, Al-Ikhlas, Al-Falaq and An-Nas. The complete Mushaf will load from a verified Quran source.
          </T>
          <GhostButton label="Mark as last read" icon="bookmark-check-outline" tone="gold" onPress={() => d.setLastRead(n, 1)} />
        </Card>
      )}

      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Tap an ayah to save your place · long-press to bookmark</T>

      <Row gap={10}>
        <GhostButton label={n > 1 ? `‹ ${SURAHS[n - 2].name}` : '—'} onPress={() => n > 1 && go(n - 1)} style={{ flex: 1 }} />
        <GhostButton label={n < 114 ? `${SURAHS[n].name} ›` : '—'} onPress={() => n < 114 && go(n + 1)} style={{ flex: 1 }} />
      </Row>
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center', fontFamily: fonts.regular }}>
        English lines are plain-language meanings, not a formal translation.
      </T>
    </Screen>
  );
}
