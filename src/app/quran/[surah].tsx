// Surah reader (free). Full text is bundled in the app; recitation streams
// from the configured audio server, or plays from an offline download.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioPlaylist, useAudioPlaylistStatus } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader, Card, GhostButton, Icon, IconButton, type IconName, Pill, Row, Screen, T } from '@/components/ui';
import { ReciterRow } from '@/components/ReciterRow';
import { MiniPlayer, QuranNowPlaying, type PlayerActions, type PlayerView } from '@/components/QuranPlayer';
import { reciterById, reciterLabel } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { SURAHS, surahByNumber } from '@/data/quran';
import { QURAN_TEXT_CREDIT, getAyahs, nextAyah, pageOf, type Ayah } from '@/lib/quranText';
import { khatamStatus, resumeAt } from '@/data/khatam';
import { useEntitlement } from '@/premium/entitlement';
import { ReaderSettingsSheet } from '@/components/ReaderSettings';
import { HifzSheet, type HifzRange } from '@/components/HifzSheet';
import { useHifz } from '@/data/hifz';
import { arabicStyle, useReaderSettings } from '@/data/readerSettings';
import { sakinahVoices } from '@/data/sakinahSettings';
import { langById, surahTranslation, translationCredit, useTranslationLang } from '@/lib/translations';
import { hasWordMeanings, surahWords, WORD_BY_WORD_CREDIT, type Word } from '@/lib/wordByWord';
import { useQuranSetup } from '@/data/quranSetup';
import { ayahSource, deleteSurahDownload, downloadSurah, isSurahDownloaded, offlineSupported } from '@/lib/recitation';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { usePresence } from '@/server/live';

const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
/** A list row: one ayah (ayah layout) or a whole mushaf page (mushaf layout). */
type Item = { key: string; page: number; ayahs: Ayah[] };
/** One track of the recitation queue: an ayah, and which of its voices (0 = reciter). */
type QItem = { a: number; step: number };
/** Ayat queued at a time, and how few may be left before the next batch is queued. */
const QUEUE_CHUNK = 10;
const QUEUE_REFILL = 3;
const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

export default function SurahReader() {
  usePresence('quran'); // counts you in the live numbers while this screen is open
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
  // Word-by-word meanings (Ayah by ayah layout only), fetched once per surah and language.
  const showWords = rs.wordByWord && !mushaf;
  const [words, setWords] = useState<{ key: string; list?: Word[][]; error?: boolean }>({ key: '' });
  useEffect(() => {
    if (!showWords) return;
    let live = true;
    surahWords(lang, n)
      .then((list) => live && setWords({ key: transKey, list }))
      .catch(() => live && setWords({ key: transKey, error: true }));
    return () => {
      live = false;
    };
  }, [transKey, showWords]); // eslint-disable-line react-hooks/exhaustive-deps
  const wordsOf = (a: Ayah) => (words.key === transKey ? words.list?.[a.n - 1] : undefined);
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
  // Ayahs scrolled past count toward the daily goal (small steps only, not big jumps).
  const counted = useRef<number | null>(null);
  useEffect(() => {
    const prev = counted.current;
    counted.current = lastVisible;
    if (prev == null) return;
    if (lastVisible > prev && lastVisible - prev <= 30) useQuranSetup.getState().markRead(n, prev, lastVisible);
    else if (lastVisible !== prev) useQuranSetup.getState().markRead(n, lastVisible);
    // Reading by scrolling keeps the Quran streak too, like tapping or listening does.
    if (lastVisible !== prev) d.markQuranDay();
  }, [lastVisible, n]); // eslint-disable-line react-hooks/exhaustive-deps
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
  // Listening plays from one native queue (ExoPlayer on Android, AVQueuePlayer on iOS).
  // The phone buffers the coming ayat while one is recited and moves on to the next
  // with no pause. Ayat are queued 10 at a time, and the next 10 are added well before
  // the queue runs out. Downloaded surahs play from the phone, so there is no waiting
  // on the internet either.
  const pl = useAudioPlaylist({ updateInterval: 250 });
  const plSt = useAudioPlaylistStatus(pl);
  const queue = useRef<QItem[]>([]); // mirrors the playlist, one entry per track
  const queueStarted = useRef(0); // when the queue was last rebuilt (ignore a stale "finished")
  const [queueOn, setQueueOn] = useState(false); // the playlist (not the Hifz players) is playing
  // Hifz repeats ayat with a pause to recite back, so it keeps two plain players
  // that take turns, loading one ayah at a time.
  const pA = useAudioPlayer(null);
  const pB = useAudioPlayer(null);
  const stA = useAudioPlayerStatus(pA);
  const stB = useAudioPlayerStatus(pB);
  const players = [pA, pB] as const;
  const [active, setActive] = useState<0 | 1>(0);
  const activeRef = useRef<0 | 1>(0);
  const player = players[active];
  const single = active === 0 ? stA : stB;
  const plError = (plSt as { error?: unknown }).error;
  const status = queueOn
    ? {
        playing: plSt.playing,
        isBuffering: plSt.isBuffering,
        currentTime: plSt.currentTime,
        duration: plSt.duration,
        error: typeof plError === 'string' ? plError : (plError as { message?: string } | undefined)?.message,
      }
    : single;
  const queued = useRef<string | null>(null); // the uri waiting in the other player
  const [full, setFull] = useState(false); // full-screen player
  const [timer, setTimer] = useState(0); // sleep timer, minutes
  const [playing, setPlaying] = useState<number | null>(null); // ayah number in the current queue
  // Hifz: repeat each ayah of a range, with a pause to recite it back.
  // rep and round count from 0. It plays the Arabic only.
  const [hifz, setHifz] = useState<(HifzRange & { rep: number; round: number }) | null>(null);
  const [hifzOpen, setHifzOpen] = useState(false);
  const [reciting, setReciting] = useState(false); // in the pause after an ayah
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const pauseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hifzVoice = sakinahVoices({ mode: 'arabic', reciter: null, speaker: rs.speaker }, d.reciter)[0];
  const hidden = (a: number) => !!hifz && rs.hifz.hide && a >= hifz.from && a <= hifz.to && !revealed.has(a);
  const hz = useHifz();
  const learned = hz.memorised[n] ?? [];
  const finishHifz = (r: HifzRange) => {
    hz.markRevised(n);
    const missing = [];
    for (let a = r.from; a <= r.to; a++) if (!learned.includes(a)) missing.push(a);
    if (!missing.length) return;
    const label = r.from === r.to ? `ayah ${r.from}` : `ayat ${r.from}–${r.to}`;
    Alert.alert('MashaAllah, session done', `Have you memorised ${label}?`, [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Mark memorised', onPress: () => hz.markRange(n, r.from, r.to) },
    ]);
  };
  const reveal = (a: number) => setRevealed((x) => new Set(x).add(a));
  // Voices per ayah: the reciter, the spoken meaning, or both one after the other.
  const voices = hifz ? [hifzVoice] : rs.listen === 'arabic' ? [d.reciter] : sakinahVoices({ mode: rs.listen, reciter: null, speaker: rs.speaker }, d.reciter);
  const [voiceStep, setVoiceStep] = useState(0);
  const [continuous, setContinuous] = useState(true);
  const [dl, setDl] = useState<{ done: number; total: number } | null>(null);
  const [downloaded, setDownloaded] = useState(() => voices.every((v) => isSurahDownloaded(v, n)));

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);
  useEffect(() => setDownloaded(voices.every((v) => isSurahDownloaded(v, n))), [voices.join(), n]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Shows an ayah as the one being recited: highlight, progress, scroll. */
  const showAyah = (a: number, step: number) => {
    setReciting(false);
    useQuranSetup.getState().markRead(n, a);
    setPlaying(a);
    setVoiceStep(step);
    if (step > 0) return; // same ayah, next voice: no scroll
    d.setLastRead(n, a);
    if (useReaderSettings.getState().follow) list.current?.scrollToIndex({ index: indexOfAyah(a), viewPosition: 0.3, animated: true });
  };

  // ---- the queue (normal listening) ----
  const itemAfter = (it: QItem): QItem | null =>
    it.step + 1 < voices.length ? { a: it.a, step: it.step + 1 } : continuous && it.a < s.ayahs ? { a: it.a + 1, step: 0 } : null;
  const addTrack = (it: QItem) => {
    queue.current.push(it);
    pl.add({ uri: ayahSource(voices[it.step] ?? voices[0], n, it.a) });
  };
  /** Queues the next QUEUE_CHUNK ayat after the last queued track. */
  const extendQueue = () => {
    const q = queue.current;
    let it = q.length ? itemAfter(q[q.length - 1]) : null;
    const until = it ? it.a + QUEUE_CHUNK : 0;
    while (it && it.a < until) {
      addTrack(it);
      it = itemAfter(it);
    }
  };
  /** Starts a fresh queue at this ayah. */
  const startQueue = (a: number, step = 0) => {
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    pA.pause();
    pB.pause();
    queued.current = null;
    pl.pause();
    pl.clear();
    queue.current = [];
    queueStarted.current = Date.now();
    addTrack({ a, step });
    extendQueue();
    pl.skipTo(0); // also wakes the player if the last queue had ended
    pl.playbackRate = useReaderSettings.getState().rate || 1;
    pl.play();
    setQueueOn(true);
    showAyah(a, step);
  };
  /** Plays this ayah: jumps within the queue when it's already there (no reload), else starts a new one. */
  const jumpTo = (a: number) => {
    const i = queueOn ? queue.current.findIndex((x) => x.a === a && x.step === 0) : -1;
    if (i < 0) return startQueue(a);
    pl.skipTo(i);
    if (queue.current.length - i <= QUEUE_REFILL * voices.length) extendQueue();
    pl.play();
    showAyah(a, 0);
  };

  // The queue moved on to the next track: follow it, and top it up before it runs out.
  useEffect(() => {
    if (!queueOn) return;
    const q = queue.current;
    if (plSt.trackCount !== q.length) return; // a status from before the queue changed
    const i = plSt.currentIndex;
    if (q.length - i <= QUEUE_REFILL * voices.length) extendQueue();
    const it = q[i];
    if (it && (it.a !== playing || it.step !== voiceStep)) showAyah(it.a, it.step);
  }, [plSt.currentIndex, plSt.trackCount]); // eslint-disable-line react-hooks/exhaustive-deps

  // The last queued ayah finished: the recitation is over.
  useEffect(() => {
    if (!queueOn || !plSt.didJustFinish || Date.now() - queueStarted.current < 1000) return;
    const q = queue.current;
    if (!q.length || plSt.currentIndex < q.length - 1) return;
    setQueueOn(false);
    setPlaying(null);
  }, [plSt.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Continuous play" or the voices changed mid-recitation: redo what comes after this track.
  useEffect(() => {
    if (!queueOn) return;
    const q = queue.current;
    const i = pl.currentIndex;
    for (let k = q.length - 1; k > i; k--) pl.remove(k);
    q.length = Math.min(q.length, i + 1);
    extendQueue();
  }, [continuous, voices.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Hifz (two players taking turns) ----
  const playSingle = (a: number, step = 0, voice?: string) => {
    if (queueOn) {
      pl.pause();
      pl.clear();
      queue.current = [];
      setQueueOn(false);
    }
    const uri = ayahSource(voice ?? voices[step] ?? voices[0], n, a);
    let p = players[activeRef.current];
    if (queued.current === uri) {
      // The next ayah is already loaded in the other player: switch to it.
      p.pause();
      const other = (1 - activeRef.current) as 0 | 1;
      activeRef.current = other;
      setActive(other);
      p = players[other];
      queued.current = null;
    } else {
      players[1 - activeRef.current].pause();
      p.replace({ uri });
    }
    p.shouldCorrectPitch = true;
    p.setPlaybackRate(useReaderSettings.getState().rate || 1);
    p.play();
    showAyah(a, step);
  };
  /** Plays an ayah: in Hifz one at a time, otherwise from the gapless queue. */
  const playAyah = (a: number, step = 0, voice?: string) => (voice !== undefined || hifz ? playSingle(a, step, voice) : step > 0 ? startQueue(a, step) : jumpTo(a));

  // A new speed from the settings applies to the ayah that is playing.
  useEffect(() => {
    pA.setPlaybackRate(rs.rate || 1);
    pB.setPlaybackRate(rs.rate || 1);
    pl.playbackRate = rs.rate || 1;
  }, [rs.rate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sleep timer: stop the recitation when it runs out.
  useEffect(() => {
    if (!timer) return;
    const t = setTimeout(() => {
      stop();
      setTimer(0);
    }, timer * 60000);
    return () => clearTimeout(t);
  }, [timer]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hifz: when an ayah finishes, repeat it, pause, or go on.
  useEffect(() => {
    if (!single.didJustFinish || playing == null || !hifz || queueOn) return;
    const { each, rounds, pause } = rs.hifz;
    const next =
      hifz.rep + 1 < each ? { ...hifz, rep: hifz.rep + 1 }
      : playing < hifz.to ? { ...hifz, rep: 0 }
      : !rounds || hifz.round + 1 < rounds ? { ...hifz, rep: 0, round: hifz.round + 1 }
      : null;
    if (!next) {
      stop();
      return finishHifz(hifz);
    }
    const ayah = next.rep > 0 ? playing : playing < hifz.to && next.round === hifz.round ? playing + 1 : hifz.from;
    const go = () => {
      setHifz(next);
      playSingle(ayah);
    };
    if (pause) {
      setReciting(true);
      pauseTimer.current = setTimeout(go, pause * 1000);
    } else go();
  }, [single.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = () => {
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    pA.pause();
    pB.pause();
    pl.pause();
    pl.clear();
    queue.current = [];
    setQueueOn(false);
    setPlaying(null);
    setHifz(null);
    setReciting(false);
  };
  const startHifz = (r: HifzRange) => {
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    setHifzOpen(false);
    setRevealed(new Set());
    setHifz({ ...r, rep: 0, round: 0 });
    playSingle(r.from, 0, hifzVoice);
  };
  const skipNext = () => {
    if (playing == null) return;
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    if (hifz) {
      if (playing < hifz.to) {
        setHifz({ ...hifz, rep: 0 });
        playSingle(playing + 1);
      } else stop();
    } else if (playing < s.ayahs) jumpTo(playing + 1);
  };
  const skipPrev = () => {
    if (playing == null) return;
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    if (hifz) {
      setHifz({ ...hifz, rep: 0 });
      playSingle(Math.max(hifz.from, playing - 1));
    } else jumpTo(Math.max(1, playing - 1));
  };
  const pauseNow = () => (queueOn ? pl.pause() : player.pause());
  const toggle = () => {
    if (playing == null) return playAyah(params.ayah ? Number(params.ayah) : 1);
    if (status.playing) pauseNow();
    else if (queueOn) pl.play();
    else player.play();
  };

  // Stop audio when leaving / switching surah.
  useEffect(() => () => {
    pA.pause();
    pB.pause();
    pl.pause();
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const nowAyah = playing != null ? ayahs[playing - 1] : undefined;
  const playerView: PlayerView = {
    surahName: s.name,
    surah: n,
    ayah: playing ?? 1,
    total: s.ayahs,
    arabic: nowAyah?.ar,
    meaning: nowAyah ? translationOf(nowAyah) ?? nowAyah.en : undefined,
    voiceLine: voices.length > 1 ? `Now: ${reciterLabel(reciterById(voices[voiceStep] ?? voices[0]))} · then ${voiceStep === 0 ? 'meaning' : 'next ayah'}` : reciter,
    playing: status.playing,
    buffering: status.isBuffering,
    progress: status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0,
    continuous,
    timer,
    saved: downloaded,
    dl,
    hifzLine: hifz ? (reciting ? 'Your turn: recite it back…' : `Ayat ${hifz.from}–${hifz.to} · ${hifz.rep + 1} of ${rs.hifz.each} · round ${hifz.round + 1}${rs.hifz.rounds ? ` of ${rs.hifz.rounds}` : ''}`) : undefined,
  };
  const playerActions: PlayerActions = {
    onToggle: toggle,
    onPrev: skipPrev,
    onNext: skipNext,
    onStop: () => {
      stop();
      setTimer(0);
      setFull(false);
    },
    onRepeat: () => setContinuous((c) => !c),
    setTimer,
    onDownload: () => (downloaded ? removeDownload() : download()),
  };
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
          {learned.length ? <Pill label={learned.length === s.ayahs ? 'Memorised' : `Hifz ${learned.length}/${s.ayahs}`} tone="emerald" icon="check-decagram" /> : null}
        </Row>
      </Card>

      {/* Recitation controls: one slim row */}
      <Row gap={6}>
        <ReciterRow compact onOpen={stop} />
        <Chip icon={continuous ? 'repeat' : 'repeat-once'} label={continuous ? 'Continuous play' : 'Play one ayah'} on={!continuous} onPress={() => setContinuous((c) => !c)} />
        {offlineSupported ? (
          dl ? (
            <View style={{ height: 38, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.full, borderWidth: 1, borderColor: colors.goldStroke }}>
              <ActivityIndicator color={colors.gold} size="small" />
              <T v="labelXs" color={colors.gold}>{Math.round((dl.done / Math.max(1, dl.total)) * 100)}%</T>
            </View>
          ) : downloaded ? (
            <Chip icon="check-circle" label="Saved offline. Tap to remove" on tone="emerald" onPress={removeDownload} />
          ) : (
            <Chip icon="download" label="Download surah" onPress={download} />
          )
        ) : null}
        <Chip icon="brain" label={hifz ? `Hifz: ayat ${hifz.from}–${hifz.to}` : 'Hifz mode'} text="Hifz" on={!!hifz} onPress={() => setHifzOpen(true)} />
      </Row>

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
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>{QURAN_TEXT_CREDIT}{rs.translation && tl.key ? ` ${translationCredit(lang, n) ?? ''}` : ''}{showWords ? ` ${WORD_BY_WORD_CREDIT}` : ''}</T>
    </View>
  );

  return (
    <Screen scroll={false}>
      <ReaderSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <HifzSheet visible={hifzOpen} onClose={() => setHifzOpen(false)} surah={n} surahName={s.name} total={s.ayahs} start={hifz?.from ?? lastVisible} onStart={startHifz} />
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
                            if (hidden(a.n)) return reveal(a.n);
                            setSelected(selected === a.n ? null : a.n);
                            setLastVisible(a.n);
                            d.setLastRead(n, a.n);
                          }}
                          onLongPress={() => d.toggleBookmark(n, a.n)}
                          style={{ ...arStyle, fontFamily: fonts.quran, backgroundColor: hidden(a.n) ? colors.glass2 : on ? colors.goldSoft : 'transparent', color: hidden(a.n) ? 'transparent' : undefined }}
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
                      <Pressable hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: learned.includes(a.n) }} accessibilityLabel={`Ayah ${a.n} memorised`} onPress={() => hz.toggle(n, a.n)}>
                        <Icon name={learned.includes(a.n) ? 'check-decagram' : 'check-decagram-outline'} size={20} color={learned.includes(a.n) ? colors.emeraldBright : colors.textMuted} />
                      </Pressable>
                      <Pressable hitSlop={8} onPress={() => d.toggleBookmark(n, a.n)}>
                        <Icon name={marked ? 'bookmark' : 'bookmark-outline'} size={20} color={marked ? colors.emeraldBright : colors.textMuted} />
                      </Pressable>
                      <Pressable hitSlop={8} onPress={() => (current && status.playing ? pauseNow() : playAyah(a.n))}>
                        <Icon name={current && status.playing ? 'pause-circle' : 'play-circle-outline'} size={22} color={current ? colors.gold : colors.textMuted} />
                      </Pressable>
                    </Row>
                  </Row>
                ) : null}
                {hidden(a.n) ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Show ayah ${a.n}`} onPress={() => reveal(a.n)} style={{ alignItems: 'center', gap: 4, paddingVertical: 18, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.glassStrokeStrong, backgroundColor: colors.glass1 }}>
                    <Icon name="eye-off-outline" size={20} color={colors.textMuted} />
                    <T v="bodySm" color={colors.textMuted}>Recite ayah {a.n} from memory, then tap to check</T>
                  </Pressable>
                ) : showWords && wordsOf(a) ? (
                <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, alignItems: 'flex-start' }}>
                  {wordsOf(a)!.map((w, i) => (
                    <View key={i} style={{ alignItems: 'center', maxWidth: 140, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.03)' }}>
                      <T v="quran" style={{ ...arStyle, lineHeight: Math.round(arStyle.fontSize * 1.9), textAlign: 'center' }}>{w.ar}</T>
                      <T v="bodySm" color={colors.gold} style={{ fontSize: Math.max(11, rs.translationSize - 3), lineHeight: Math.round(Math.max(11, rs.translationSize - 3) * 1.35), textAlign: 'center' }}>{w.meaning}</T>
                    </View>
                  ))}
                  <View style={{ justifyContent: 'center', paddingHorizontal: 4 }}>
                    <T v="quran" color={marked ? colors.emeraldBright : colors.gold} style={{ fontSize: Math.round(arStyle.fontSize * 0.8), lineHeight: Math.round(arStyle.fontSize * 1.9) }}>﴿{toArabicDigits(a.n)}﴾</T>
                  </View>
                </View>
                ) : (
                <T v="quran" style={{ ...arStyle, textAlign: 'right', writingDirection: 'rtl' }}>
                  {a.ar} <T v="quran" color={marked ? colors.emeraldBright : colors.gold} style={{ fontSize: Math.round(arStyle.fontSize * 0.8), lineHeight: arStyle.lineHeight }}>﴿{toArabicDigits(a.n)}﴾</T>
                  {!rs.tools && a.sajda ? ' ۩' : ''}
                </T>
                )}
                {showWords && !wordsOf(a) && !hidden(a.n) ? (
                  <T v="bodySm" color={colors.textFaint}>{words.key === transKey && words.error ? 'Word meanings need the internet once, then they’re saved.' : 'Loading word meanings…'}</T>
                ) : null}
                {showWords && wordsOf(a) && a.n === 1 && !hasWordMeanings(lang) ? (
                  <T v="bodySm" color={colors.textFaint}>Word meanings aren’t available in {tl.label} yet, so they’re shown in English.</T>
                ) : null}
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
          <MiniPlayer v={playerView} a={playerActions} onExpand={() => setFull(true)} />
        ) : (
          <Pressable onPress={toggle} style={{ alignSelf: 'flex-end' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, height: 50, borderRadius: 25, backgroundColor: colors.gold }}>
              <Icon name="play" size={22} color={colors.onGold} />
              <T v="labelMd" color={colors.onGold}>Play recitation</T>
            </View>
          </Pressable>
        )}
      </View>
      {playing != null ? <QuranNowPlaying visible={full} onClose={() => setFull(false)} v={playerView} a={playerActions} /> : null}
      {status.error ? (
        <View style={{ position: 'absolute', top: insets.top + 60, left: space.margin, right: space.margin }}>
          <Card variant="ember"><T v="bodySm">Couldn’t play audio: {status.error}</T></Card>
        </View>
      ) : null}
    </Screen>
  );
}

/** A small round toolbar button; `text` shows a word next to the icon. */
function Chip({ icon, label, text, on, tone = 'gold', onPress }: { icon: IconName; label: string; text?: string; on?: boolean; tone?: 'gold' | 'emerald'; onPress: () => void }) {
  const c = tone === 'emerald' ? colors.emeraldBright : colors.gold;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={({ pressed }) => ({ height: 38, minWidth: 38, paddingHorizontal: text ? 12 : 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.full, borderWidth: 1, borderColor: on ? c : colors.glassStrokeStrong, backgroundColor: on ? (tone === 'emerald' ? colors.emeraldSoft : colors.goldSoft) : colors.glass1, opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={18} color={on ? c : colors.textMuted} />
      {text ? <T v="labelMd" color={on ? c : colors.text}>{text}</T> : null}
    </Pressable>
  );
}
