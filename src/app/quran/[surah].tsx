// Surah reader (free). Full text is bundled in the app; recitation streams
// from the configured audio server, or plays from an offline download.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader, Card, GhostButton, Icon, IconButton, Pill, Row, Screen, T } from '@/components/ui';
import { ReciterRow } from '@/components/ReciterRow';
import { reciterById, reciterLabel } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { SURAHS, surahByNumber } from '@/data/quran';
import { QURAN_TEXT_CREDIT, getAyahs, nextAyah, pageOf, type Ayah } from '@/lib/quranText';
import { khatamStatus, resumeAt } from '@/data/khatam';
import { useEntitlement } from '@/premium/entitlement';
import { ReaderSettingsSheet } from '@/components/ReaderSettings';
import { arabicStyle, useReaderSettings } from '@/data/readerSettings';
import { sakinahVoices } from '@/data/sakinahSettings';
import { langById, surahTranslation, useTranslationLang } from '@/lib/translations';
import { ayahSource, deleteSurahDownload, downloadSurah, isSurahDownloaded, offlineSupported } from '@/lib/recitation';
import { colors, fonts, radius, space } from '@/theme/tokens';

const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
/** A list row: one ayah (ayah layout) or a whole mushaf page (mushaf layout). */
type Item = { key: string; page: number; ayahs: Ayah[] };
const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

export default function SurahReader() {
  const params = useLocalSearchParams<{ surah: string; ayah?: string }>();
  const n = Math.min(114, Math.max(1, Number(params.surah) || 1));
  const s = surahByNumber(n);
  const d = useDevotion();
  const insets = useSafeAreaInsets();
  const ayahs = useMemo(() => getAyahs(n), [n]);
  const fav = d.favoriteSurahs.includes(n);
  const list = useRef<ComponentRef<typeof FlatList<Item>>>(null);
  const rs = useReaderSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const mushaf = rs.mode === 'mushaf';
  const items = useMemo<Item[]>(() => {
    if (!mushaf) return ayahs.map((a) => ({ key: String(a.n), page: a.page, ayahs: [a] }));
    const out: Item[] = [];
    for (const a of ayahs) {
      const last = out[out.length - 1];
      if (last && last.page === a.page) last.ayahs.push(a);
      else out.push({ key: `p${a.page}`, page: a.page, ayahs: [a] });
    }
    return out;
  }, [ayahs, mushaf]);
  const indexOfAyah = (an: number) => Math.max(0, items.findIndex((it) => it.ayahs.some((a) => a.n === an)));
  const [selected, setSelected] = useState<number | null>(null); // mushaf layout: tapped ayah
  const arStyle = arabicStyle(rs);
  // Translation in the chosen language (English is bundled; others load once, then work offline).
  const lang = useTranslationLang((x) => x.lang);
  const tl = langById(lang);
  const [trans, setTrans] = useState<{ key: string; list?: string[]; error?: boolean }>({ key: '' });
  const transKey = `${lang}:${n}`;
  useEffect(() => {
    if (!rs.translation || !tl.key) return;
    let live = true;
    surahTranslation(lang, n)
      .then((list) => live && setTrans({ key: transKey, list }))
      .catch(() => live && setTrans({ key: transKey, error: true }));
    return () => {
      live = false;
    };
  }, [transKey, rs.translation]); // eslint-disable-line react-hooks/exhaustive-deps
  const translationOf = (a: Ayah): string | undefined => (!tl.key ? a.en : trans.key === transKey ? trans.list?.[a.n - 1] : undefined);
  const transStyle = {
    fontSize: tl.rtl ? rs.translationSize + 3 : rs.translationSize,
    lineHeight: Math.round((tl.rtl ? rs.translationSize + 3 : rs.translationSize) * (tl.rtl ? 1.8 : 1.45)),
    textAlign: tl.rtl ? ('right' as const) : ('left' as const),
    writingDirection: tl.rtl ? ('rtl' as const) : ('ltr' as const),
  };
  // Once the big header scrolls away, a slim bar keeps Back and settings in reach.
  const [scrolled, setScrolled] = useState(false);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/quran'));
  // Keep the screen on while reading (if chosen); released when leaving the reader.
  useEffect(() => {
    if (!rs.keepAwake) return;
    activateKeepAwakeAsync('quran-reader').catch(() => {});
    return () => {
      deactivateKeepAwake('quran-reader').catch(() => {});
    };
  }, [rs.keepAwake]);

  // ---- khatam ----
  const { hasAccess } = useEntitlement();
  const plan = hasAccess('khatamPlan') ? d.plan : null;
  const kst = plan ? khatamStatus(plan) : null;
  const khatam = plan && kst && !kst.done ? { st: kst, at: resumeAt(plan), endPage: plan.pagesRead + kst.leftToday } : null;
  // The last ayah on screen: "Read to here" marks up to it.
  const [lastVisible, setLastVisible] = useState(params.ayah ? Number(params.ayah) : 1);
  // The last ayah that ends on screen above the khatam bar. Measured on screen after scrolling,
  // which is more reliable than FlatList's viewability (wrong on web for long Arabic rows).
  const rows = useRef(new Map<number, ComponentRef<typeof View>>());
  const bar = useRef<ComponentRef<typeof View>>(null);
  const measureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const measureVisible = () => {
    if (measureTimer.current) clearTimeout(measureTimer.current);
    measureTimer.current = setTimeout(() => {
      // Without the khatam bar, measure against the bottom of the screen (above the play button).
      const withBottom = (fn: (barTop: number) => void) =>
        bar.current ? bar.current.measureInWindow((_bx, top) => fn(top)) : fn(Dimensions.get('window').height - insets.bottom - 80);
      withBottom((barTop) => {
        const found: number[] = [];
        let partial: { last: number; frac: number } | null = null;
        let pending = rows.current.size;
        if (!pending) return;
        rows.current.forEach((r, an) =>
          r.measureInWindow((_x, y, _w, h) => {
            if (h > 0 && y + h > 0 && y + h <= barTop) found.push(an); // ends on screen, above the bar
            else if (h > 0 && y < barTop && y + h > barTop) partial = { last: an, frac: (barTop - y) / h }; // runs under the bar
            if (--pending > 0) return;
            let pick = found.length ? Math.max(...found) : 0;
            // A tall row (a mushaf page) crossing the bar: estimate the last ayah above it by text length.
            const p = partial as { last: number; frac: number } | null;
            const item = p ? items.find((it) => it.ayahs[it.ayahs.length - 1].n === p.last) : undefined;
            if (p && item) {
              const total = item.ayahs.reduce((t, x) => t + x.ar.length, 0);
              let acc = 0;
              for (const x of item.ayahs) {
                acc += x.ar.length;
                if (acc / total <= p.frac && x.n > pick) pick = x.n;
              }
            }
            if (pick) setLastVisible(pick);
          }),
        );
      });
    }, 180);
  };
  const markRead = () => {
    if (!plan) return;
    const next = nextAyah(n, lastVisible);
    const pages = next ? pageOf(next.surah, next.ayah) - 1 : 604;
    const doMark = () => d.markKhatamTo(n, lastVisible);
    if (pages < plan.pagesRead)
      Alert.alert('Move your khatam back?', `You are already past page ${plan.pagesRead}. Mark only up to ${n}:${lastVisible} (page ${pages + 1})?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Move back', onPress: doMark },
      ]);
    else if (pages - plan.pagesRead > 40)
      // Probably reading something else (e.g. Al-Kahf on Friday), not the khatam portion.
      Alert.alert('Move your khatam ahead?', `This marks ${pages - plan.pagesRead} pages as read, up to page ${pages}.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Mark as read', onPress: doMark },
      ]);
    else doMark();
  };

  // ---- audio ----
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [playing, setPlaying] = useState<number | null>(null); // ayah number in the current queue
  // Voices per ayah: the reciter, the spoken meaning, or both one after the other.
  const voices = rs.listen === 'arabic' ? [d.reciter] : sakinahVoices({ mode: rs.listen, reciter: null, speaker: rs.speaker }, d.reciter);
  const [voiceStep, setVoiceStep] = useState(0);
  const [continuous, setContinuous] = useState(true);
  const [dl, setDl] = useState<{ done: number; total: number } | null>(null);
  const [downloaded, setDownloaded] = useState(() => voices.every((v) => isSurahDownloaded(v, n)));

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);
  useEffect(() => setDownloaded(voices.every((v) => isSurahDownloaded(v, n))), [voices.join(), n]); // eslint-disable-line react-hooks/exhaustive-deps

  const playAyah = useCallback(
    (a: number, step = 0) => {
      player.replace({ uri: ayahSource(voices[step] ?? voices[0], n, a) });
      player.play();
      setPlaying(a);
      setVoiceStep(step);
      if (step > 0) return; // same ayah, next voice: no scroll
      d.setLastRead(n, a);
      if (useReaderSettings.getState().follow) list.current?.scrollToIndex({ index: indexOfAyah(a), viewPosition: 0.3, animated: true });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player, voices.join(), n, items],
  );

  // Auto-advance to the next ayah when one finishes.
  useEffect(() => {
    if (!status.didJustFinish || playing == null) return;
    if (voiceStep + 1 < voices.length) playAyah(playing, voiceStep + 1); // e.g. the Urdu meaning after the Arabic
    else if (continuous && playing < s.ayahs) playAyah(playing + 1);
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
      // Every voice you hear (e.g. the reciter and the Urdu meaning).
      for (let i = 0; i < voices.length; i++) {
        await downloadSurah(voices[i], n, (done, total) => setDl({ done: i * total + done, total: total * voices.length }));
        d.markDownloaded(voices[i], n, true);
      }
      surahTranslation(lang, n).catch(() => undefined);
      setDownloaded(true);
    } catch {
      // keep streaming; a partial download resumes next time
    } finally {
      setDl(null);
    }
  };
  const removeDownload = () => {
    voices.forEach((v) => {
      deleteSurahDownload(v, n);
      d.markDownloaded(v, n, false);
    });
    setDownloaded(false);
  };

  const go = (to: number) => {
    stop();
    router.replace({ pathname: '/quran/[surah]', params: { surah: String(to) } });
  };
  const reciter = voices.map((v) => reciterLabel(reciterById(v))).join(' + ');
  const initialIndex = params.ayah ? indexOfAyah(Math.max(1, Math.min(s.ayahs, Number(params.ayah)))) : 0;

  const header = (
    <View style={{ gap: space.md, marginBottom: space.sm }}>
      <AppHeader back subtitle={`Surah ${n}`} right={
          <Row gap={6}>
            <IconButton icon="format-size" label="Reading settings" color={colors.gold} onPress={() => setSettingsOpen(true)} />
            <IconButton icon={fav ? 'star' : 'star-outline'} label={fav ? 'Remove from favorites' : 'Add to favorites'} color={colors.gold} onPress={() => d.toggleFavoriteSurah(n)} />
          </Row>
        } />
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
        <ReciterRow onOpen={stop} />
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
        <T v="quran" color={colors.gold} style={{ textAlign: 'center', fontSize: Math.max(24, rs.arabicSize - 2), lineHeight: Math.max(24, rs.arabicSize - 2) * 2 }}>{BISMILLAH}</T>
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
      <ReaderSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <FlatList
        key={rs.mode} // layouts have different rows
        ref={list}
        data={items}
        keyExtractor={(it) => it.key}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        initialScrollIndex={initialIndex > 0 ? initialIndex : undefined}
        onScrollToIndexFailed={({ index }) => setTimeout(() => list.current?.scrollToIndex({ index, viewPosition: 0.3, animated: false }), 300)}
        contentContainerStyle={{ paddingBottom: (playing != null ? 110 : 40) + (khatam ? 90 : 0) + (selected != null ? 70 : 0) + insets.bottom }}
        onScroll={(e) => {
          const past = e.nativeEvent.contentOffset.y > 220;
          if (past !== scrolled) setScrolled(past);
          measureVisible();
        }}
        scrollEventThrottle={100}
        onContentSizeChange={measureVisible}
        showsVerticalScrollIndicator={false}
        initialNumToRender={mushaf ? 4 : 20}
        windowSize={11}
        renderItem={({ item, index }) => {
          const first = item.ayahs[0];
          const prev = items[index - 1];
          const newPage = !prev || prev.page !== item.page;
          const atAyah = khatam && khatam.at.surah === n ? item.ayahs.find((x) => x.n === khatam.at.ayah) : undefined;
          const youAreHere = !!atAyah && (mushaf || atAyah === first);
          const todayEnds = khatam && newPage && khatam.st.leftToday > 0 && item.page === khatam.endPage + 1;
          const lastAyah = item.ayahs[item.ayahs.length - 1];
          const divider =
            newPage || youAreHere ? (
              <Row gap={8} style={{ paddingTop: index === 0 ? 0 : space.md, paddingBottom: 6 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: todayEnds ? colors.goldStroke : colors.glassStrokeStrong }} />
                {todayEnds ? <Pill label="Today’s portion ends here" tone="gold" icon="flag-checkered" /> : null}
                {youAreHere ? <Pill label={mushaf ? `Khatam: continue at ${n}:${atAyah!.n}` : 'Khatam: continue here'} tone="emerald" icon="bookmark-check" /> : null}
                {newPage ? <T v="labelXs" color={colors.textFaint}>Page {item.page}{!prev || prev.ayahs[0].juz !== first.juz ? ` · Juz ${first.juz}` : ''}</T> : null}
                <View style={{ flex: 1, height: 1, backgroundColor: todayEnds ? colors.goldStroke : colors.glassStrokeStrong }} />
              </Row>
            ) : null;
          const rowRef = (r: ComponentRef<typeof View> | null) => {
            if (r) rows.current.set(lastAyah.n, r);
            else rows.current.delete(lastAyah.n);
          };

          if (mushaf) {
            // The page's ayat flow together; tap one to select it.
            return (
              <View>
                {divider}
                <View ref={rowRef} style={{ paddingVertical: 6, paddingHorizontal: 4 }}>
                  <T v="quran" style={{ ...arStyle, textAlign: 'justify', writingDirection: 'rtl' }}>
                    {item.ayahs.map((a) => {
                      const on = selected === a.n || playing === a.n;
                      const marked = d.isBookmarked(n, a.n);
                      return (
                        <Text
                          key={a.n}
                          onPress={() => {
                            setSelected(selected === a.n ? null : a.n);
                            setLastVisible(a.n);
                            d.setLastRead(n, a.n);
                          }}
                          onLongPress={() => d.toggleBookmark(n, a.n)}
                          style={{ ...arStyle, fontFamily: fonts.quran, backgroundColor: on ? colors.goldSoft : 'transparent' }}
                        >
                          {a.ar} <T v="quran" color={marked ? colors.emeraldBright : colors.gold} style={{ fontSize: Math.round(arStyle.fontSize * 0.8), lineHeight: arStyle.lineHeight }}>﴿{toArabicDigits(a.n)}﴾</T>{a.sajda ? ' ۩' : ''}{' '}
                        </Text>
                      );
                    })}
                  </T>
                </View>
              </View>
            );
          }

          const a = first;
          const marked = d.isBookmarked(n, a.n);
          const current = playing === a.n;
          const highlight = current || (params.ayah && Number(params.ayah) === a.n && playing == null);
          return (
            <Pressable onLongPress={() => d.toggleBookmark(n, a.n)} onPress={() => {
              d.setLastRead(n, a.n);
              setLastVisible(a.n); // tap an ayah to choose where "Read to" marks
            }}>
              {divider}
              <View ref={rowRef} style={{ gap: 10, paddingVertical: space.md, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.glassStroke, backgroundColor: highlight ? colors.goldSoft : 'transparent', borderRadius: highlight ? radius.md : 0 }}>
                {rs.tools ? (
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
                ) : null}
                <T v="quran" style={{ ...arStyle, textAlign: 'right', writingDirection: 'rtl' }}>
                  {a.ar} <T v="quran" color={marked ? colors.emeraldBright : colors.gold} style={{ fontSize: Math.round(arStyle.fontSize * 0.8), lineHeight: arStyle.lineHeight }}>﴿{toArabicDigits(a.n)}﴾</T>
                  {!rs.tools && a.sajda ? ' ۩' : ''}
                </T>
                {rs.translation ? (
                  translationOf(a) ? (
                    <T v="bodyMd" color={colors.textMuted} style={transStyle}>{translationOf(a)}</T>
                  ) : trans.key === transKey && trans.error ? (
                    <T v="bodySm" color={colors.textFaint}>{tl.label} translation needs the internet once, then it’s saved. Showing English: {a.en}</T>
                  ) : (
                    <T v="bodySm" color={colors.textFaint}>Loading {tl.label}…</T>
                  )
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />

      {scrolled ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: space.margin, paddingTop: insets.top + 6, paddingBottom: 8, backgroundColor: 'rgba(6,11,22,0.96)', borderBottomWidth: 1, borderBottomColor: colors.glassStroke }}>
          <IconButton icon="chevron-left" label="Back" onPress={goBack} />
          <Pressable accessibilityRole="button" accessibilityLabel="Back to the top of the surah" onPress={() => list.current?.scrollToOffset({ offset: 0, animated: true })} style={{ flex: 1, alignItems: 'center' }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{s.name}</T>
            <T v="labelXs" color={colors.textFaint}>Page {ayahs[lastVisible - 1]?.page ?? ayahs[0].page} · Juz {ayahs[lastVisible - 1]?.juz ?? s.juz} · tap for top</T>
          </Pressable>
          <IconButton icon="format-size" label="Reading settings" color={colors.gold} onPress={() => setSettingsOpen(true)} />
        </View>
      ) : null}

      {/* Khatam bar + mini player / play button */}
      <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: insets.bottom + 12, gap: 8 }}>
        {mushaf && selected != null ? (
          <Card variant="raised" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, backgroundColor: 'rgba(16,27,49,0.97)' }}>
            <Pill label={`${n}:${selected}`} tone="gold" />
            <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }} numberOfLines={2}>{(ayahs[selected - 1] && translationOf(ayahs[selected - 1])) ?? ayahs[selected - 1]?.en}</T>
            <IconButton icon={d.isBookmarked(n, selected) ? 'bookmark' : 'bookmark-outline'} label="Bookmark" color={colors.emeraldBright} onPress={() => d.toggleBookmark(n, selected)} />
            <IconButton icon="play-circle-outline" label="Play from here" color={colors.gold} onPress={() => playAyah(selected)} />
            <IconButton icon="close" label="Close" onPress={() => setSelected(null)} />
          </Card>
        ) : null}
        {khatam ? (
          <View ref={bar}>
          <Card variant="emerald" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, backgroundColor: 'rgba(10,24,30,0.97)' }}>
            <Icon name="flag-checkered" size={20} color={colors.emeraldBright} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>Page {ayahs[lastVisible - 1]?.page ?? ayahs[0].page} of 604</T>
              <T v="bodySm" color={colors.textMuted} numberOfLines={1}>
                {khatam.st.leftToday ? `${khatam.st.leftToday} left today · to p. ${khatam.endPage}` : 'Today’s portion done ✓'}
              </T>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Mark read up to ayah ${n}:${lastVisible}`} onPress={markRead} style={({ pressed }) => ({ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.emeraldSoft, borderWidth: 1, borderColor: colors.emeraldStroke, opacity: pressed ? 0.7 : 1 })}>
              <T v="labelMd" color={colors.emeraldBright}>Read to {n}:{lastVisible} ✓</T>
            </Pressable>
          </Card>
          </View>
        ) : null}
        {playing != null ? (
          <Card variant="gold" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
            <Pressable onPress={toggle} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
              {status.isBuffering && !status.playing ? <ActivityIndicator color={colors.onGold} /> : <Icon name={status.playing ? 'pause' : 'play'} size={24} color={colors.onGold} />}
            </Pressable>
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{s.name} · Ayah {playing}</T>
              <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{voices.length > 1 ? `Now: ${reciterLabel(reciterById(voices[voiceStep] ?? voices[0]))} · then ${voiceStep === 0 ? 'meaning' : 'next ayah'}` : reciter}{downloaded ? ' · offline' : ''}</T>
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

