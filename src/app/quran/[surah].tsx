// Surah reader (free). Full text is bundled in the app; recitation streams
// from the configured audio server, or plays from an offline download.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader, Card, Chip, GhostButton, Icon, IconButton, Pill, Row, Screen, T } from '@/components/ui';
import { RECITERS } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { SURAHS, surahByNumber } from '@/data/quran';
import { QURAN_TEXT_CREDIT, getAyahs, type Ayah } from '@/lib/quranText';
import { ayahSource, deleteSurahDownload, downloadSurah, isSurahDownloaded, offlineSupported } from '@/lib/recitation';
import { colors, fonts, radius, space } from '@/theme/tokens';

const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

export default function SurahReader() {
  const params = useLocalSearchParams<{ surah: string; ayah?: string }>();
  const n = Math.min(114, Math.max(1, Number(params.surah) || 1));
  const s = surahByNumber(n);
  const d = useDevotion();
  const insets = useSafeAreaInsets();
  const ayahs = useMemo(() => getAyahs(n), [n]);
  const fav = d.favoriteSurahs.includes(n);
  const list = useRef<ComponentRef<typeof FlatList<Ayah>>>(null);

  // ---- audio ----
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [playing, setPlaying] = useState<number | null>(null); // ayah number in the current queue
  const [continuous, setContinuous] = useState(true);
  const [showReciters, setShowReciters] = useState(false);
  const [dl, setDl] = useState<{ done: number; total: number } | null>(null);
  const [downloaded, setDownloaded] = useState(() => isSurahDownloaded(d.reciter, n));

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);
  useEffect(() => setDownloaded(isSurahDownloaded(d.reciter, n)), [d.reciter, n]);

  const playAyah = useCallback(
    (a: number) => {
      player.replace({ uri: ayahSource(d.reciter, n, a) });
      player.play();
      setPlaying(a);
      d.setLastRead(n, a);
      list.current?.scrollToIndex({ index: a - 1, viewPosition: 0.3, animated: true });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player, d.reciter, n],
  );

  // Auto-advance to the next ayah when one finishes.
  useEffect(() => {
    if (!status.didJustFinish || playing == null) return;
    if (continuous && playing < s.ayahs) playAyah(playing + 1);
    else setPlaying(null);
  }, [status.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = () => {
    player.pause();
    setPlaying(null);
  };
  const toggle = () => {
    if (playing == null) return playAyah(params.ayah ? Number(params.ayah) : 1);
    if (status.playing) player.pause();
    else player.play();
  };

  // Stop audio when leaving / switching surah.
  useEffect(() => () => player.pause(), [n]); // eslint-disable-line react-hooks/exhaustive-deps

  const download = async () => {
    setDl({ done: 0, total: s.ayahs });
    try {
      await downloadSurah(d.reciter, n, (done, total) => setDl({ done, total }));
      d.markDownloaded(d.reciter, n, true);
      setDownloaded(true);
    } catch {
      // keep streaming; a partial download resumes next time
    } finally {
      setDl(null);
    }
  };
  const removeDownload = () => {
    deleteSurahDownload(d.reciter, n);
    d.markDownloaded(d.reciter, n, false);
    setDownloaded(false);
  };

  const go = (to: number) => {
    stop();
    router.replace({ pathname: '/quran/[surah]', params: { surah: String(to) } });
  };
  const reciter = RECITERS.find((r) => r.id === d.reciter) ?? RECITERS[0];
  const initialIndex = params.ayah ? Math.max(0, Math.min(s.ayahs - 1, Number(params.ayah) - 1)) : 0;

  const header = (
    <View style={{ gap: space.md, marginBottom: space.sm }}>
      <AppHeader back subtitle={`Surah ${n}`} right={<IconButton icon={fav ? 'star' : 'star-outline'} color={colors.gold} onPress={() => d.toggleFavoriteSurah(n)} />} />
      <Card variant="gold" style={{ alignItems: 'center', gap: 6 }}>
        <T v="arabic" style={{ fontSize: 34, lineHeight: 52 }} color={colors.goldBright}>سورة {s.ar}</T>
        <T v="headlineMd">{s.name}</T>
        <Row gap={6}>
          <Pill label={s.type} tone={s.type === 'Meccan' ? 'gold' : 'emerald'} />
          <Pill label={`${s.ayahs} ayahs`} tone="neutral" />
          <Pill label={`Juz ${s.juz} · p. ${ayahs[0].page}`} tone="neutral" />
        </Row>
      </Card>

      {/* Recitation controls */}
      <Card variant="raised" style={{ gap: 10 }}>
        <Pressable onPress={() => setShowReciters((v) => !v)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={8} style={{ flex: 1 }}>
              <Icon name="account-voice" size={18} color={colors.gold} />
              <T v="bodyMd" numberOfLines={1} style={{ flex: 1 }}>{reciter.name}</T>
            </Row>
            <Icon name={showReciters ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
          </Row>
        </Pressable>
        {showReciters ? (
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {RECITERS.map((r) => (
              <Chip key={r.id} label={r.name.split(' ').slice(-1)[0]} active={r.id === d.reciter} onPress={() => { stop(); d.setReciter(r.id); setShowReciters(false); }} />
            ))}
          </Row>
        ) : null}
        <Row gap={8}>
          <GhostButton label={continuous ? 'Continuous' : 'One ayah'} icon={continuous ? 'repeat' : 'repeat-once'} onPress={() => setContinuous((c) => !c)} />
          {offlineSupported ? (
            dl ? (
              <Row gap={6} style={{ flex: 1, justifyContent: 'center' }}>
                <ActivityIndicator color={colors.gold} size="small" />
                <T v="labelMd" color={colors.gold}>Downloading {dl.done}/{dl.total}</T>
              </Row>
            ) : downloaded ? (
              <GhostButton label="Saved offline" icon="check-circle" tone="emerald" onPress={removeDownload} style={{ flex: 1 }} />
            ) : (
              <GhostButton label="Download surah" icon="download" tone="gold" onPress={download} style={{ flex: 1 }} />
            )
          ) : (
            <T v="bodySm" color={colors.textFaint} style={{ flex: 1 }}>Offline download works in the mobile app</T>
          )}
        </Row>
      </Card>

      {n !== 1 && n !== 9 ? (
        <T v="quran" color={colors.gold} style={{ textAlign: 'center', fontSize: 26, lineHeight: 52 }}>{BISMILLAH}</T>
      ) : null}
    </View>
  );

  const footer = (
    <View style={{ gap: space.md, paddingTop: space.md }}>
      <Row gap={10}>
        <GhostButton label={n > 1 ? `‹ ${SURAHS[n - 2].name}` : '—'} onPress={() => n > 1 && go(n - 1)} style={{ flex: 1 }} />
        <GhostButton label={n < 114 ? `${SURAHS[n].name} ›` : '—'} onPress={() => n < 114 && go(n + 1)} style={{ flex: 1 }} />
      </Row>
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>{QURAN_TEXT_CREDIT}</T>
    </View>
  );

  return (
    <Screen scroll={false}>
      <FlatList
        ref={list}
        data={ayahs}
        keyExtractor={(a) => String(a.n)}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        initialScrollIndex={initialIndex > 0 ? initialIndex : undefined}
        onScrollToIndexFailed={({ index }) => setTimeout(() => list.current?.scrollToIndex({ index, viewPosition: 0.3, animated: false }), 300)}
        contentContainerStyle={{ paddingBottom: (playing != null ? 110 : 40) + insets.bottom }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={20}
        windowSize={11}
        renderItem={({ item: a }) => {
          const marked = d.isBookmarked(n, a.n);
          const current = playing === a.n;
          const highlight = current || (params.ayah && Number(params.ayah) === a.n && playing == null);
          return (
            <Pressable onLongPress={() => d.toggleBookmark(n, a.n)} onPress={() => d.setLastRead(n, a.n)}>
              <View style={{ gap: 10, paddingVertical: space.md, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.glassStroke, backgroundColor: highlight ? colors.goldSoft : 'transparent', borderRadius: highlight ? radius.md : 0 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Row gap={6}>
                    <Pill label={`${n}:${a.n}`} tone={current ? 'gold' : 'neutral'} />
                    {a.sajda ? <Pill label="Sajdah" tone="emerald" icon="arrow-down-bold-circle-outline" /> : null}
                  </Row>
                  <Row gap={16}>
                    <Pressable hitSlop={8} onPress={() => d.toggleBookmark(n, a.n)}>
                      <Icon name={marked ? 'bookmark' : 'bookmark-outline'} size={20} color={marked ? colors.emeraldBright : colors.textMuted} />
                    </Pressable>
                    <Pressable hitSlop={8} onPress={() => (current && status.playing ? player.pause() : playAyah(a.n))}>
                      <Icon name={current && status.playing ? 'pause-circle' : 'play-circle-outline'} size={22} color={current ? colors.gold : colors.textMuted} />
                    </Pressable>
                  </Row>
                </Row>
                <T v="quran" style={{ textAlign: 'right', writingDirection: 'rtl' }}>
                  {a.ar} <T v="quran" color={colors.gold} style={{ fontSize: 22 }}>﴿{toArabicDigits(a.n)}﴾</T>
                </T>
                <T v="bodyMd" color={colors.textMuted}>{a.en}</T>
              </View>
            </Pressable>
          );
        }}
      />

      {/* Mini player / play button */}
      <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: insets.bottom + 12 }}>
        {playing != null ? (
          <Card variant="gold" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
            <Pressable onPress={toggle} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
              {status.isBuffering && !status.playing ? <ActivityIndicator color={colors.onGold} /> : <Icon name={status.playing ? 'pause' : 'play'} size={24} color={colors.onGold} />}
            </Pressable>
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{s.name} · Ayah {playing}</T>
              <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{reciter.name}{downloaded ? ' · offline' : ''}</T>
            </View>
            <IconButton icon="skip-next" onPress={() => playing < s.ayahs && playAyah(playing + 1)} />
            <IconButton icon="stop" onPress={stop} />
          </Card>
        ) : (
          <Pressable onPress={toggle} style={{ alignSelf: 'flex-end' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, height: 50, borderRadius: 25, backgroundColor: colors.gold }}>
              <Icon name="play" size={22} color={colors.onGold} />
              <T v="labelMd" color={colors.onGold}>Play recitation</T>
            </View>
          </Pressable>
        )}
      </View>
      {status.error ? (
        <View style={{ position: 'absolute', top: insets.top + 60, left: space.margin, right: space.margin }}>
          <Card variant="ember"><T v="bodySm">Couldn’t play audio: {status.error}</T></Card>
        </View>
      ) : null}
    </Screen>
  );
}

