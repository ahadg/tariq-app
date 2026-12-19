// Quran setup: a short, step-by-step walk through the reading settings, shown
// the first time the Quran opens (and again from Quran settings → Daily habit).
// Every choice writes straight into the settings the reader already uses, so
// nothing here is a copy: reader settings (display, sizes, speed, listening),
// the chosen reciter (Devotion), the translation language, and the daily goal,
// reading time and reminders (quranSetup). The last step asks friends to keep a
// shared Quran streak, through Friend streak requests.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { PLUS_ON_SALE } from '@/config';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, Switch, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VoiceRow, useVoicePreview } from '@/components/ReciterPicker';
import { ReminderCard } from '@/components/SettingsParts';
import { DialLegend, TimeDial } from '@/components/TimeDial';
import { ClockTime, GhostButton, GoldButton, Icon, type IconName, Ring, Row, T } from '@/components/ui';
import { RECITERS } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { daysToFinish, GOAL_PRESETS, minutesFor, readingSlots, useQuranSetup, type ReadingSlot } from '@/data/quranSetup';
import { ARABIC_SIZES, arabicStyle, displayModeOf, displayPatch, LINE_SPACING, RATES, TEXT_TONES, TRANSLATION_SIZES, useReaderSettings, type DisplayMode, type LineSpacing, type TextTone } from '@/data/readerSettings';
import { langById, TRANSLATION_LANGS, useTranslationLang } from '@/lib/translations';
import { hasWordMeanings } from '@/lib/wordByWord';
import { useFmtTime } from '@/lib/timeFormat';
import { useServerBuddies } from '@/server/buddies';
import { useChat } from '@/server/chat';
import { Avatar } from '@/components/Avatar';
import { colors, fonts, radius, space } from '@/theme/tokens';

type Step = 'welcome' | 'display' | 'language' | 'size' | 'voice' | 'goal' | 'time' | 'reminders' | 'friends' | 'done';

const SAMPLE_AR = 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ';
const SAMPLE_WORDS = [
  { ar: 'ٱلْحَمْدُ', en: 'All praise' },
  { ar: 'لِلَّهِ', en: 'is for Allah' },
  { ar: 'رَبِّ', en: 'Lord' },
  { ar: 'ٱلْعَٰلَمِينَ', en: 'of the worlds' },
];
const SAMPLE_MEANING = 'All praise is for Allah, Lord of all the worlds.';
const ARABIC_RECITERS = RECITERS.filter((r) => !r.translation);
const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

/* ---------- small pieces ---------- */

function Choice({ icon, title, sub, on, onPress, children }: { icon: IconName; title: string; sub: string; on: boolean; onPress: () => void; children?: ReactNode }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={onPress} style={({ pressed }) => ({ borderRadius: radius.xl, borderWidth: 1.5, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? 'rgba(245,200,105,0.10)' : colors.glass1, padding: 14, gap: 10, opacity: pressed ? 0.85 : 1 })}>
      <Row gap={12}>
        <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.gold : colors.glassStroke }}>
          <Icon name={icon} size={22} color={on ? colors.onGold : colors.textMuted} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="headlineSm" style={{ fontSize: 16 }}>{title}</T>
          <T v="bodySm" color={colors.textMuted}>{sub}</T>
        </View>
        <Icon name={on ? 'check-circle' : 'circle-outline'} size={24} color={on ? colors.gold : colors.textFaint} />
      </Row>
      {children}
    </Pressable>
  );
}

function Seg<K extends string>({ value, options, onChange }: { value: K; options: [K, string][]; onChange: (k: K) => void }) {
  return (
    <Row style={{ backgroundColor: colors.glass1, borderRadius: radius.full, padding: 4, borderWidth: 1, borderColor: colors.glassStroke }}>
      {options.map(([k, label]) => (
        <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: value === k }} onPress={() => onChange(k)} style={{ flex: 1, paddingVertical: 9, borderRadius: radius.full, alignItems: 'center', backgroundColor: value === k ? colors.gold : 'transparent' }}>
          <T v="labelMd" color={value === k ? colors.onGold : colors.textMuted}>{label}</T>
        </Pressable>
      ))}
    </Row>
  );
}

/** A size picker: tap a dot on the track, or the small / large letter. */
function SizePicker({ label, value, min, max, step, onChange, glyph }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; glyph: string }) {
  const stops = useMemo(() => {
    const out: number[] = [];
    for (let v = min; v <= max; v += step) out.push(v);
    return out;
  }, [min, max, step]);
  const go = (d: number) => onChange(Math.max(min, Math.min(max, value + d * step)));
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="labelXs" color={colors.gold}>{label}</T>
        <T v="labelMd" color={colors.textMuted}>{value}</T>
      </Row>
      <Row gap={10}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} smaller`} onPress={() => go(-1)} hitSlop={6} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
          <T v="bodyMd" style={{ fontSize: 13, fontFamily: fonts.semibold }}>{glyph}</T>
        </Pressable>
        <View style={{ flex: 1, height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ position: 'absolute', left: 6, right: 6, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)' }} />
          <View style={{ position: 'absolute', left: 6, width: `${((value - min) / (max - min)) * 96}%`, height: 4, borderRadius: 2, backgroundColor: colors.gold }} />
          {stops.map((v) => (
            <Pressable key={v} accessibilityLabel={`${label} ${v}`} onPress={() => onChange(v)} hitSlop={{ top: 14, bottom: 14 }} style={{ width: 12, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: v === value ? 20 : 6, height: v === value ? 20 : 6, borderRadius: 10, backgroundColor: v <= value ? colors.gold : colors.glassStrokeStrong, borderWidth: v === value ? 3 : 0, borderColor: '#fff' }} />
            </Pressable>
          ))}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} larger`} onPress={() => go(1)} hitSlop={6} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
          <T v="bodyMd" style={{ fontSize: 21, fontFamily: fonts.semibold }}>{glyph}</T>
        </Pressable>
      </Row>
    </View>
  );
}

/** The sample ayah, drawn the way the reader will draw it. */
function Preview({ mode }: { mode: DisplayMode }) {
  const r = useReaderSettings();
  const ar = arabicStyle(r);
  const ts = { fontSize: r.translationSize, lineHeight: Math.round(r.translationSize * 1.45) };
  return (
    <View style={{ padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: 'rgba(16,27,49,0.9)', gap: 8 }}>
      {mode === 'words' ? (
        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 }}>
          {SAMPLE_WORDS.map((w) => (
            <View key={w.ar} style={{ alignItems: 'center', paddingHorizontal: 6, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.03)' }}>
              <T v="quran" style={{ ...ar, lineHeight: Math.round(ar.fontSize * 1.9) }}>{w.ar}</T>
              <T v="bodySm" color={colors.gold} style={{ fontSize: Math.max(11, r.translationSize - 3), lineHeight: Math.round(Math.max(11, r.translationSize - 3) * 1.35) }}>{w.en}</T>
            </View>
          ))}
        </View>
      ) : (
        <T v="quran" style={{ ...ar, textAlign: 'right', writingDirection: 'rtl' }}>{SAMPLE_AR} ﴿٢﴾</T>
      )}
      {mode !== 'arabic' ? <T v="bodyMd" color={colors.textMuted} style={ts}>{SAMPLE_MEANING}</T> : null}
    </View>
  );
}

function SummaryRow({ icon, label, value, onPress }: { icon: IconName; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}. Change`} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1, opacity: pressed ? 0.75 : 1 })}>
      <Icon name={icon} size={20} color={colors.gold} />
      <T v="bodySm" color={colors.textMuted} style={{ width: 96 }}>{label}</T>
      <T v="bodyMd" style={{ flex: 1, fontFamily: fonts.semibold }} numberOfLines={1}>{value}</T>
      <Icon name="pencil-outline" size={16} color={colors.textFaint} />
    </Pressable>
  );
}

function SwitchRow({ icon, title, sub, value, onChange }: { icon: IconName; title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: value ? colors.goldStroke : colors.glassStroke, backgroundColor: colors.glass1 }}>
      <Icon name={icon} size={20} color={value ? colors.gold : colors.textMuted} />
      <View style={{ flex: 1 }}>
        <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{title}</T>
        <T v="bodySm" color={colors.textMuted}>{sub}</T>
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: colors.emerald, false: '#333' }} />
    </View>
  );
}

/* ---------- the friends step ---------- */

function ReadTogether() {
  const { buddies, requests, requestStreak, acceptRequest, refresh, loadRequests } = useServerBuddies();
  const chats = useChat((c) => c.chats);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  useEffect(() => {
    useChat.getState().loadChats(); // one chat per friend: the friends list
    refresh();
    loadRequests();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const friends = chats.map((c) => c.friend);
  const reading = new Set(buddies.filter((b) => b.deeds.some((d) => d.deed === 'quran')).map((b) => b.friend.id));
  const asked = new Set(requests.sent.filter((r) => r.deeds.includes('quran')).map((r) => r.person.id));
  const incoming = requests.received.filter((r) => r.deeds.includes('quran'));
  const toggle = (id: string) => {
    setMsg(null);
    setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  };
  const send = async () => {
    setBusy('send');
    setMsg(null);
    let sent = 0;
    let started = 0;
    try {
      for (const id of picked) (await requestStreak(id, ['quran'])) === 'started' ? started++ : sent++;
      setPicked([]);
      setMsg({ text: [sent && `Request sent to ${sent} friend${sent > 1 ? 's' : ''}. Your streak starts when they accept.`, started && `${started} had already asked you, so you’re reading together from today. 🔥`].filter(Boolean).join(' ') });
    } catch (e) {
      setMsg({ text: errText(e), bad: true });
    } finally {
      setBusy(null);
    }
  };
  const accept = async (id: string, name: string) => {
    setBusy(id);
    setMsg(null);
    try {
      await acceptRequest(id);
      setMsg({ text: `You and ${name.split(' ')[0]} now read together. 🔥` });
    } catch (e) {
      setMsg({ text: errText(e), bad: true });
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <LinearGradient colors={['rgba(239,68,68,0.18)', 'rgba(245,200,105,0.12)', 'rgba(16,27,49,0.9)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.xl, borderWidth: 1, borderColor: colors.goldStroke, padding: 16, gap: 8 }}>
        <Row gap={10}>
          <Icon name="fire" size={28} color="#FF8A4C" />
          <View style={{ flex: 1 }}>
            <T v="headlineSm" style={{ fontSize: 16 }}>A shared Quran streak</T>
            <T v="bodySm" color={colors.textMuted}>Your flame grows each day you both read. You’ll see when they’ve read, and get a nudge before the streak is at risk.</T>
          </View>
        </Row>
      </LinearGradient>

      {incoming.map((r) => (
        <Row key={r.id} gap={12} style={{ padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.emeraldStroke, backgroundColor: colors.emeraldSoft }}>
          <Avatar name={r.person.name} id={r.person.id} uri={r.person.avatarUrl} size={40} ring={colors.emeraldBright} />
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{r.person.name}</T>
            <T v="bodySm" color={colors.textMuted}>wants to read the Quran with you</T>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Accept ${r.person.name}’s request`} disabled={!!busy} onPress={() => accept(r.id, r.person.name)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.emeraldBright }}>
            {busy === r.id ? <ActivityIndicator size="small" color={colors.onGold} /> : <T v="labelMd" color={colors.onGold}>Accept</T>}
          </Pressable>
        </Row>
      ))}

      {!friends.length ? (
        <View style={{ gap: 10, padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1, alignItems: 'center' }}>
          <Icon name="account-search-outline" size={28} color={colors.gold} />
          <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Add friends first: find them in Ummah and send salam. Then you can ask them to read with you here or in Friend streaks.</T>
          <GhostButton label="Find friends" icon="account-search-outline" tone="gold" onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'nearby' } })} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <T v="labelXs" color={colors.gold}>Your friends</T>
          {friends.map((f) => {
            const together = reading.has(f.id);
            const waiting = asked.has(f.id);
            const on = picked.includes(f.id);
            const locked = together || waiting;
            return (
              <Pressable key={f.id} accessibilityRole="checkbox" accessibilityState={{ checked: on || together, disabled: locked }} disabled={locked} onPress={() => toggle(f.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: radius.lg, borderWidth: 1.5, borderColor: on ? colors.gold : colors.glassStroke, backgroundColor: on ? 'rgba(245,200,105,0.10)' : colors.glass1, opacity: pressed ? 0.8 : 1 })}>
                <Avatar name={f.name} id={f.id} uri={f.avatarUrl} size={40} ring={on ? colors.gold : colors.glassStrokeStrong} />
                <T v="bodyMd" style={{ flex: 1, fontFamily: fonts.semibold }} numberOfLines={1}>{f.name}</T>
                {together ? <T v="labelMd" color={colors.emeraldBright}>Reading together 🔥</T> : waiting ? <T v="labelMd" color={colors.textMuted}>Requested</T> : <Icon name={on ? 'check-circle' : 'circle-outline'} size={24} color={on ? colors.gold : colors.textFaint} />}
              </Pressable>
            );
          })}
          <GoldButton label={busy === 'send' ? 'Sending…' : picked.length ? `Ask ${picked.length === 1 ? friends.find((f) => f.id === picked[0])?.name.split(' ')[0] : `${picked.length} friends`} to read with you` : 'Pick friends to read with'} icon="send" onPress={send} disabled={!!busy || !picked.length} />
          <T v="bodySm" color={colors.textFaint}>They get a request and start the streak with one tap.{PLUS_ON_SALE ? ' Both of you need Tariq+.' : ''}</T>
        </View>
      )}
      {msg ? <T v="bodySm" color={msg.bad ? colors.ember : colors.emeraldBright}>{msg.text}</T> : null}
      <Pressable accessibilityRole="link" onPress={() => router.push('/buddies')} style={{ alignSelf: 'center', padding: 6 }}>
        <T v="labelMd" color={colors.gold}>See all friend streaks ›</T>
      </Pressable>
    </View>
  );
}

/* ---------- the screen ---------- */

export default function QuranSetup() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const r = useReaderSettings();
  const { lang, setLang } = useTranslationLang();
  const { reciter, setReciter } = useDevotion();
  const q = useQuranSetup();
  const preview = useVoicePreview();
  const { fmtTime } = useFmtTime();
  const [showAllVoices, setShowAllVoices] = useState(false);
  const mode = displayModeOf(r);

  const steps = useMemo<Step[]>(() => ['welcome', 'display', ...(mode === 'arabic' ? [] : (['language'] as Step[])), 'size', 'voice', 'goal', 'time', 'reminders', 'friends', 'done'], [mode]);
  const [step, setStep] = useState<Step>('welcome');
  const idx = Math.max(0, steps.indexOf(step));
  const counted: Step[] = steps.filter((s) => s !== 'welcome' && s !== 'done');
  const stepNo = counted.indexOf(step) + 1;

  // Slide each step in.
  const anim = useRef(new Animated.Value(1)).current;
  const dir = useRef(1);
  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const go = (s: Step, d = 1) => {
    preview.stop();
    dir.current = d;
    setStep(s);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const finish = async (skipped = false) => {
    preview.stop();
    q.set({ done: true });
    if (!skipped && (q.reminder || q.nudge.enabled || q.kahf)) await q.askPermission();
    q.replan();
    if (router.canGoBack()) router.back();
    else router.replace('/quran');
  };
  const next = async () => {
    if (step === 'reminders' && (q.reminder || q.nudge.enabled || q.kahf)) await q.askPermission();
    if (step === 'done') return finish();
    go(steps[idx + 1]);
  };
  const back = () => (idx > 0 ? go(steps[idx - 1], -1) : router.canGoBack() ? router.back() : router.replace('/quran'));

  const slots = readingSlots();
  // First time here: "After Fajr" means after today's real Fajr, not a fixed 05:30.
  useEffect(() => {
    const s = useQuranSetup.getState();
    const slot = readingSlots().find((x) => x.id === s.slot);
    if (!s.done && slot) s.set({ time: slot.time });
  }, []);
  const slotLabel = q.slot === 'custom' ? 'Your own time' : slots.find((s) => s.id === q.slot)?.label ?? 'Your own time';
  const mins = minutesFor(q.dailyAyahs);
  const dial = Math.min(width - space.margin * 2, 320);

  const heads: Record<Step, { eyebrow: string; title: string; sub: string }> = {
    welcome: { eyebrow: 'Your Quran', title: 'Let’s make the Quran yours', sub: 'A minute of setup, so every time you open it, it reads just the way you like.' },
    display: { eyebrow: 'How you read', title: 'How would you like to read?', sub: 'You can switch any time from the reading settings.' },
    language: { eyebrow: 'Meaning', title: 'Meaning in which language?', sub: mode === 'words' ? 'Languages marked “Word by word” also have each word’s meaning. Others show word meanings in English.' : 'The meaning under each ayah. English works offline; others download once.' },
    size: { eyebrow: 'Comfort', title: 'Make it easy on your eyes', sub: 'Pick sizes that feel right. The preview shows exactly how it will look.' },
    voice: { eyebrow: 'Listening', title: 'Choose your reciter', sub: 'Tap play to hear a sample, then pick the voice that moves you.' },
    goal: { eyebrow: 'Daily goal', title: 'How many ayahs each day?', sub: 'Small and constant is most beloved to Allah. Start gently; you can raise it later.' },
    time: { eyebrow: 'Reading time', title: 'When will you read?', sub: 'Pick a moment, or drag around the dial to choose your own.' },
    reminders: { eyebrow: 'Reminders', title: 'A gentle nudge, at the right time', sub: 'Turn on the ones that help you. Nothing noisy.' },
    friends: { eyebrow: 'Optional', title: 'Read together with a friend', sub: 'Keep each other going with a shared streak.' },
    done: { eyebrow: 'All set', title: 'Bismillah, you’re ready', sub: 'Here’s your Quran. Tap anything to change it.' },
  };
  const h = heads[step];

  const body = (() => {
    switch (step) {
      case 'welcome':
        return (
          <View style={{ alignItems: 'center', gap: 22, paddingTop: 10 }}>
            <Ring value={1} size={170} stroke={4}>
              <T v="quran" color={colors.goldBright} style={{ fontSize: 34, lineHeight: 70 }}>ٱقْرَأْ</T>
            </Ring>
            <T v="quote" color={colors.textMuted} style={{ textAlign: 'center' }}>“Read in the name of your Lord who created.” · Al-ʿAlaq 96:1</T>
            <View style={{ alignSelf: 'stretch', gap: 8 }}>
              {([
                ['book-open-variant', 'How it looks', 'Arabic, meaning or word by word, in your size'],
                ['account-voice', 'How it sounds', 'Your reciter and speed'],
                ['target', 'Your habit', 'A daily goal, a time and kind reminders'],
                ['account-group', 'Your people', 'Optionally, a friend to read with'],
              ] as [IconName, string, string][]).map(([icon, t, s]) => (
                <Row key={t} gap={12} style={{ padding: 12, borderRadius: radius.lg, backgroundColor: colors.glass1, borderWidth: 1, borderColor: colors.glassStroke }}>
                  <Icon name={icon} size={20} color={colors.gold} />
                  <View style={{ flex: 1 }}>
                    <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{t}</T>
                    <T v="bodySm" color={colors.textMuted}>{s}</T>
                  </View>
                </Row>
              ))}
            </View>
          </View>
        );
      case 'display':
        return (
          <View style={{ gap: 12 }}>
            {([
              ['arabic', 'text-box-outline', 'Arabic only', 'The pure Quran text, nothing else'],
              ['meaning', 'translate', 'Arabic with meaning', 'Each ayah, then its meaning in your language'],
              ['words', 'alphabetical-variant', 'Word by word', 'Every Arabic word with its meaning under it'],
            ] as [DisplayMode, IconName, string, string][]).map(([m, icon, t, s]) => (
              <Choice key={m} icon={icon} title={t} sub={s} on={mode === m} onPress={() => r.set(displayPatch(m))}>
                {mode === m ? <Preview mode={m} /> : null}
              </Choice>
            ))}
            {mode !== 'words' ? (
              <View style={{ gap: 6, marginTop: 4 }}>
                <T v="labelXs" color={colors.gold}>Layout</T>
                <Seg value={r.mode} onChange={(m) => r.set({ mode: m })} options={[['ayah', 'Ayah by ayah'], ['mushaf', 'Mushaf page']]} />
              </View>
            ) : null}
          </View>
        );
      case 'language':
        return (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {TRANSLATION_LANGS.map((l) => {
              const on = l.id === lang;
              const wbw = mode === 'words' && hasWordMeanings(l.id);
              return (
                <Pressable key={l.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={l.label} onPress={() => setLang(l.id)} style={({ pressed }) => ({ width: (width - space.margin * 2 - 10) / 2, minHeight: 78, padding: 12, gap: 2, borderRadius: radius.lg, borderWidth: 1.5, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? 'rgba(245,200,105,0.10)' : colors.glass1, opacity: pressed ? 0.8 : 1 })}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T v="headlineSm" style={{ fontSize: 17, flex: 1 }} numberOfLines={1}>{l.id === 'en.saheeh' ? 'English' : l.native}</T>
                    {on ? <Icon name="check-circle" size={18} color={colors.gold} /> : null}
                  </Row>
                  <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{l.id === 'en.saheeh' ? 'Saheeh International' : l.id === 'en' ? 'Pickthall · offline' : l.label}</T>
                  {wbw ? <T v="labelXs" color={colors.emeraldBright} style={{ marginTop: 2 }}>Word by word</T> : null}
                </Pressable>
              );
            })}
          </View>
        );
      case 'size':
        return (
          <View style={{ gap: 16 }}>
            <Preview mode={mode} />
            <SizePicker label="Arabic size" glyph="ع" value={r.arabicSize} min={ARABIC_SIZES.min} max={ARABIC_SIZES.max} step={ARABIC_SIZES.step} onChange={(arabicSize) => r.set({ arabicSize })} />
            {mode !== 'arabic' ? <SizePicker label="Meaning size" glyph="A" value={r.translationSize} min={TRANSLATION_SIZES.min} max={TRANSLATION_SIZES.max} step={TRANSLATION_SIZES.step} onChange={(translationSize) => r.set({ translationSize })} /> : null}
            <View style={{ gap: 6 }}>
              <T v="labelXs" color={colors.gold}>Line spacing</T>
              <Seg<LineSpacing> value={r.spacing} onChange={(spacing) => r.set({ spacing })} options={(Object.keys(LINE_SPACING) as LineSpacing[]).map((k) => [k, LINE_SPACING[k].label])} />
            </View>
            <View style={{ gap: 6 }}>
              <T v="labelXs" color={colors.gold}>Text colour</T>
              <Row gap={8}>
                {(Object.keys(TEXT_TONES) as TextTone[]).map((k) => (
                  <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: r.tone === k }} onPress={() => r.set({ tone: k })} style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8, borderRadius: radius.md, borderWidth: 1, borderColor: r.tone === k ? colors.gold : colors.glassStrokeStrong, backgroundColor: r.tone === k ? colors.goldSoft : 'transparent' }}>
                    <T v="quran" style={{ fontSize: 22, lineHeight: 46, color: TEXT_TONES[k].color }}>بِسْمِ</T>
                    <T v="labelXs" color={r.tone === k ? colors.gold : colors.textMuted}>{TEXT_TONES[k].label}</T>
                  </Pressable>
                ))}
              </Row>
            </View>
          </View>
        );
      case 'voice': {
        const list = showAllVoices ? ARABIC_RECITERS : ARABIC_RECITERS.slice(0, 5);
        const chosenHidden = !list.some((x) => x.id === reciter) ? ARABIC_RECITERS.find((x) => x.id === reciter) : undefined;
        return (
          <View style={{ gap: 10 }}>
            {[...(chosenHidden ? [chosenHidden] : []), ...list].map((x) => (
              <VoiceRow key={x.id} r={x} chosen={x.id === reciter} playing={preview.sample === x.id} loading={preview.loading} onListen={() => preview.listen(x.id)} onChoose={() => setReciter(x.id)} />
            ))}
            {preview.error ? <T v="bodySm" color={colors.ember}>Couldn’t play that sample. Check your internet and try again.</T> : null}
            {!showAllVoices ? (
              <Pressable accessibilityRole="button" onPress={() => setShowAllVoices(true)} style={{ alignSelf: 'center', padding: 6 }}>
                <T v="labelMd" color={colors.gold}>Show all {ARABIC_RECITERS.length} reciters</T>
              </Pressable>
            ) : null}
            <T v="labelXs" color={colors.gold} style={{ marginTop: 8 }}>Recitation speed</T>
            <Row gap={8}>
              {RATES.map((x) => {
                const on = r.rate === x.rate;
                return (
                  <Pressable key={x.rate} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${x.label}, ${x.note}`} onPress={() => r.set({ rate: x.rate })} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1.5, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : colors.glass1 }}>
                    <Icon name="speedometer" size={18} color={on ? colors.gold : colors.textMuted} />
                    <T v="headlineSm" style={{ fontSize: 15 }} color={on ? colors.gold : colors.text}>{x.label}</T>
                  </Pressable>
                );
              })}
            </Row>
            <T v="bodySm" color={colors.textFaint}>{RATES.find((x) => x.rate === r.rate)?.note}. Applies to the recitation in the reader.</T>
            <View style={{ marginTop: 6 }}>
              <SwitchRow icon="translate" title="Hear the meaning too" sub={`After each ayah, its meaning is read aloud`} value={r.listen === 'both'} onChange={(v) => r.set({ listen: v ? 'both' : 'arabic' })} />
            </View>
          </View>
        );
      }
      case 'goal': {
        const days = daysToFinish(q.dailyAyahs);
        return (
          <View style={{ gap: 18, alignItems: 'center' }}>
            <Row gap={18}>
              <Pressable accessibilityRole="button" accessibilityLabel="Fewer ayahs" onPress={() => q.set({ dailyAyahs: Math.max(1, q.dailyAyahs - 1) })} style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
                <Icon name="minus" size={24} />
              </Pressable>
              <Ring value={Math.min(1, q.dailyAyahs / 50)} size={170} stroke={10}>
                <T v="displayHero" style={{ fontSize: 52, lineHeight: 60 }}>{q.dailyAyahs}</T>
                <T v="labelXs" color={colors.gold}>ayahs a day</T>
              </Ring>
              <Pressable accessibilityRole="button" accessibilityLabel="More ayahs" onPress={() => q.set({ dailyAyahs: Math.min(300, q.dailyAyahs + 1) })} style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
                <Icon name="plus" size={24} />
              </Pressable>
            </Row>
            <Row gap={8} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              {GOAL_PRESETS.map((n) => {
                const on = q.dailyAyahs === n;
                return (
                  <Pressable key={n} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => q.set({ dailyAyahs: n })} style={{ paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.full, borderWidth: 1.5, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.gold : 'transparent' }}>
                    <T v="labelMd" color={on ? colors.onGold : colors.text}>{n}</T>
                  </Pressable>
                );
              })}
            </Row>
            <Row gap={10} style={{ alignSelf: 'stretch' }}>
              <View style={{ flex: 1, padding: 14, borderRadius: radius.lg, backgroundColor: colors.glass1, borderWidth: 1, borderColor: colors.glassStroke, gap: 2 }}>
                <Icon name="clock-outline" size={18} color={colors.gold} />
                <T v="headlineSm">≈ {mins} min</T>
                <T v="bodySm" color={colors.textMuted}>each day</T>
              </View>
              <View style={{ flex: 1, padding: 14, borderRadius: radius.lg, backgroundColor: colors.glass1, borderWidth: 1, borderColor: colors.glassStroke, gap: 2 }}>
                <Icon name="flag-checkered" size={18} color={colors.emeraldBright} />
                <T v="headlineSm">{days > 365 ? `${(days / 365).toFixed(1)} years` : `${days} days`}</T>
                <T v="bodySm" color={colors.textMuted}>to finish the whole Quran</T>
              </View>
            </Row>
            <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Want to finish by a date? The Khatam plan in Quran settings sets a daily portion for you.</T>
          </View>
        );
      }
      case 'time':
        return (
          <View style={{ gap: 16 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {[...slots, { id: 'custom' as const, label: 'Custom', sub: 'Drag the dial', icon: 'gesture-swipe' as IconName, time: q.time }].map((s) => {
                const on = q.slot === s.id;
                return (
                  <Pressable key={s.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${s.label}${s.id !== 'custom' ? `, ${fmtTime(s.time)}` : ''}`} onPress={() => q.set(s.id === 'custom' ? { slot: 'custom' } : { slot: s.id as ReadingSlot, time: s.time })} style={{ width: 118, padding: 12, gap: 4, borderRadius: radius.lg, borderWidth: 1.5, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? 'rgba(245,200,105,0.12)' : colors.glass1 }}>
                    <Icon name={s.icon as IconName} size={22} color={on ? colors.gold : colors.textMuted} />
                    <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{s.label}</T>
                    {s.id === 'custom' ? <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{s.sub}</T> : <ClockTime v="bodySm" color={colors.textMuted} time={s.time} />}
                  </Pressable>
                );
              })}
            </ScrollView>
            <TimeDial size={dial} time={q.time} minutes={mins} label={slotLabel} onChange={(time) => q.set({ time, slot: 'custom' })} />
            <DialLegend />
            <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>The gold arc is your {mins}-minute reading. Green dots are today’s prayer times.</T>
          </View>
        );
      case 'reminders':
        return (
          <View style={{ gap: 10 }}>
            <SwitchRow icon="bell-ring-outline" title={`Time to read · ${fmtTime(q.time)}`} sub={`Every day: “${q.dailyAyahs} ayahs today, about ${mins} minutes”`} value={q.reminder} onChange={(reminder) => q.set({ reminder })} />
            <ReminderCard title="Still time today" icon="weather-night" tint={['#C4B5FD', '#7C6CF0']} enabled={q.nudge.enabled} time={q.nudge.time} presets={[{ label: 'After Isha', time: '21:00' }, { label: 'Before bed', time: '22:30' }]} onToggle={(enabled) => q.set({ nudge: { ...q.nudge, enabled } })} onTime={(time) => q.set({ nudge: { ...q.nudge, time } })} />
            <T v="bodySm" color={colors.textFaint} style={{ marginTop: -4, marginLeft: 4 }}>Only if you haven’t reached today’s goal yet.</T>
            <SwitchRow icon="calendar-star" title="Surah Al-Kahf on Fridays" sub={`Friday morning, ${fmtTime('09:00')}`} value={q.kahf} onChange={(kahf) => q.set({ kahf })} />
            <SwitchRow icon="volume-high" title="Reminder sound" sub="Off means a silent notification" value={q.sound} onChange={(sound) => q.set({ sound })} />
            <T v="labelXs" color={colors.gold} style={{ marginTop: 8 }}>While reading</T>
            <SwitchRow icon="cellphone-lock" title="Keep the screen on" sub="No dimming while a surah is open" value={r.keepAwake} onChange={(keepAwake) => r.set({ keepAwake })} />
            <SwitchRow icon="arrow-down-circle-outline" title="Follow the recitation" sub="Scroll to each ayah as it plays" value={r.follow} onChange={(follow) => r.set({ follow })} />
          </View>
        );
      case 'friends':
        return <ReadTogether />;
      case 'done': {
        const voice = RECITERS.find((x) => x.id === reciter)?.name ?? '';
        return (
          <View style={{ gap: 8 }}>
            <SummaryRow icon="book-open-variant" label="Reading" value={mode === 'arabic' ? 'Arabic only' : mode === 'meaning' ? 'Arabic with meaning' : 'Word by word'} onPress={() => go('display', -1)} />
            {mode !== 'arabic' ? <SummaryRow icon="translate" label="Meaning" value={langById(lang).label} onPress={() => go('language', -1)} /> : null}
            <SummaryRow icon="format-size" label="Text size" value={`Arabic ${r.arabicSize}${mode !== 'arabic' ? ` · meaning ${r.translationSize}` : ''}`} onPress={() => go('size', -1)} />
            <SummaryRow icon="account-voice" label="Reciter" value={`${voice} · ${r.rate}×`} onPress={() => go('voice', -1)} />
            <SummaryRow icon="target" label="Daily goal" value={`${q.dailyAyahs} ayahs · ≈ ${mins} min`} onPress={() => go('goal', -1)} />
            <SummaryRow icon="clock-outline" label="Reading time" value={`${slotLabel} · ${fmtTime(q.time)}`} onPress={() => go('time', -1)} />
            <SummaryRow icon="bell-ring-outline" label="Reminders" value={[q.reminder && 'Daily', q.nudge.enabled && 'Evening', q.kahf && 'Al-Kahf'].filter(Boolean).join(', ') || 'Off'} onPress={() => go('reminders', -1)} />
          </View>
        );
      }
    }
  })();

  const cta = step === 'welcome' ? 'Let’s begin' : step === 'done' ? 'Start reading' : step === 'friends' ? 'Continue' : 'Next';

  return (
    <View style={{ flex: 1, backgroundColor: colors.void }}>
      <LinearGradient colors={['#14233F', colors.void, colors.void]} locations={[0, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      {/* Top bar: back, progress, skip */}
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: space.margin, gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} hitSlop={10} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glassStroke }}>
            <Icon name="chevron-left" size={22} />
          </Pressable>
          {stepNo > 0 ? <T v="labelXs" color={colors.textMuted}>Step {stepNo} of {counted.length}</T> : <View />}
          {step !== 'done' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Skip the setup" onPress={() => finish(true)} hitSlop={10} style={{ paddingHorizontal: 6, paddingVertical: 8 }}>
              <T v="labelMd" color={colors.textMuted}>Skip</T>
            </Pressable>
          ) : <View style={{ width: 38 }} />}
        </Row>
        <Row gap={4}>
          {counted.map((s, i) => (
            <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < stepNo ? colors.gold : step === 'done' ? colors.emeraldBright : 'rgba(255,255,255,0.1)' }} />
          ))}
        </Row>
      </View>

      <ScrollView ref={scroll} scrollEnabled={step !== 'time'} contentContainerStyle={{ padding: space.margin, paddingBottom: 40, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ gap: space.lg, opacity: anim, transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [24 * dir.current, 0] }) }] }}>
          <View style={{ gap: 6 }}>
            <T v="labelXs" color={colors.gold}>{h.eyebrow}</T>
            <T v="headlineLg">{h.title}</T>
            <T v="bodyMd" color={colors.textMuted}>{h.sub}</T>
          </View>
          {body}
        </Animated.View>
      </ScrollView>

      <View style={{ paddingHorizontal: space.margin, paddingTop: 10, paddingBottom: insets.bottom + 14, gap: 8, borderTopWidth: 1, borderTopColor: colors.glassStroke, backgroundColor: 'rgba(7,11,20,0.92)' }}>
        <GoldButton label={cta} icon={step === 'done' ? 'book-open-page-variant' : 'arrow-right'} onPress={next} />
        {step === 'friends' ? (
          <Pressable accessibilityRole="button" onPress={() => go('done')} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <T v="labelMd" color={colors.textMuted}>Maybe later</T>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
