// Tasbih (free): a realistic string of beads, or a plain counter.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TasbihStrand } from '@/components/TasbihStrand';
import { AppHeader, Card, Chip, GoldButton, Icon, IconButton, type IconName, Inset, Pill, ProgressBar, Ring, Row, Screen, SectionHeader, T } from '@/components/ui';
import { useDevotion } from '@/data/DevotionContext';
import { BEAD_TYPES } from '@/data/tasbih';
import { useTasbih, type Vibration } from '@/data/useTasbih';
import { PremiumBadge } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const DHIKR = [
  { id: 'subhan', arabic: 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ', latin: 'SubhanAllah wa bi-Hamdihi', meaning: 'Glory be to Allah and His praise', title: 'SubhanAllah', sub: 'Glory & Praise', promise: 'Whoever says this 100 times, sins are forgiven even if they were like the foam of the sea.' },
  { id: 'istighfar', arabic: 'أَسْتَغْفِرُ اللّٰهَ', latin: 'Astaghfirullah', meaning: 'I seek forgiveness from Allah', title: 'Seeking Forgiveness', sub: 'Lifting grave shadows', promise: 'Whoever holds fast to istighfar, Allah appoints for him an exit from every distress.' },
  { id: 'hawqala', arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ', latin: 'La hawla wa la quwwata illa billah', meaning: 'There is no might nor power except with Allah', title: 'La Hawla', sub: 'Treasure of Jannah', promise: 'It is one of the treasures of Paradise.' },
];

const DAILY_GOAL = 500;

const MODES: { id: 'beads' | 'counter'; label: string; icon: IconName; colors: [string, string] }[] = [
  { id: 'beads', label: 'Beads', icon: 'dots-circle', colors: ['#BE185D', '#7C3AED'] },
  { id: 'counter', label: 'Counter', icon: 'gesture-tap', colors: ['#047857', '#0369A1'] },
];

const VIBRATIONS: { id: Vibration; label: string; icon: IconName; color: string }[] = [
  { id: 'off', label: 'Off', icon: 'vibrate-off', color: '#475569' },
  { id: 'light', label: 'Light', icon: 'feather', color: '#047857' },
  { id: 'medium', label: 'Medium', icon: 'vibrate', color: '#B45309' },
  { id: 'strong', label: 'Strong', icon: 'flash', color: '#BE123C' },
];

/** Volume steps, quiet to loud. */
const VOLUME_COLORS = ['#10B981', '#22C55E', '#4ADE80', '#A3E635', '#FACC15', '#FBBF24', '#F59E0B', '#FB923C', '#F97316', '#EF4444'];
const MAX_TARGET = 9999;

type TasbihState = ReturnType<typeof useTasbih>;

function SettingsSheet({ t, onClose }: { t: TasbihState; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const setVolume = (v: number) => {
    const volume = Math.max(0, Math.min(10, v));
    t.set({ volume });
    t.click(volume, 'off');
  };
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close settings" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(5,7,15,0.5)' }} />
      <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.margin, paddingBottom: insets.bottom + space.lg, gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="headlineSm">Sound and vibration</T>
          <IconButton icon="close" onPress={onClose} />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={8}>
            <Icon name={t.volume ? 'volume-high' : 'volume-off'} size={20} color={colors.gold} />
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>Bead sound</T>
          </Row>
          <T v="headlineSm" color={t.volume ? VOLUME_COLORS[t.volume - 1] : colors.textMuted}>{t.volume ? `${t.volume * 10}%` : 'Off'}</T>
        </Row>
        <Row gap={10}>
          <IconButton icon="minus" onPress={() => setVolume(t.volume - 1)} />
          <View style={{ flex: 1, flexDirection: 'row', height: 44 }}>
            {VOLUME_COLORS.map((c, i) => (
              <Pressable key={c} accessibilityLabel={`Volume ${(i + 1) * 10}%`} onPress={() => setVolume(i + 1)} style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 2 }}>
                <View style={{ height: 14 + i * 3.3, borderRadius: 4, backgroundColor: i < t.volume ? c : colors.glassStrokeStrong }} />
              </Pressable>
            ))}
          </View>
          <IconButton icon="plus" onPress={() => setVolume(t.volume + 1)} />
        </Row>
        <Row gap={8} style={{ marginTop: space.sm }}>
          <Icon name="vibrate" size={20} color={colors.gold} />
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>Vibration</T>
        </Row>
        <Row gap={8}>
          {VIBRATIONS.map((v) => {
            const active = t.vibration === v.id;
            return (
              <Pressable
                key={v.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => { t.set({ vibration: v.id }); t.click(0, v.id); }}
                style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: active ? '#fff' : colors.glassStroke, backgroundColor: active ? v.color : colors.glass1 }}
              >
                <Icon name={v.icon} size={22} color={active ? '#fff' : colors.textMuted} />
                <T v="labelMd" color={active ? '#fff' : colors.textMuted}>{v.label}</T>
              </Pressable>
            );
          })}
        </Row>
      </View>
    </Modal>
  );
}

/** Change one of the three counts. Sits high on the screen, clear of the keyboard. */
function CountEditor({ t, onClose }: { t: TasbihState; onClose: () => void }) {
  const [text, setText] = useState(`${t.target}`);
  const n = Number(text);
  const valid = n >= 1 && n <= MAX_TARGET;
  const save = () => {
    if (!valid) return;
    if (n !== t.target) t.set({ target: n, total: 0, presets: t.presets.includes(n) ? t.presets : t.presets.map((p) => (p === t.target ? n : p)) });
    onClose();
  };
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={{ flex: 1, paddingTop: 150, paddingHorizontal: space.margin }}>
        <Pressable accessibilityLabel="Cancel" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(5,7,15,0.75)' }} />
        <Card variant="gold" style={{ backgroundColor: colors.surface, gap: space.md }}>
          <T v="headlineSm" style={{ textAlign: 'center' }}>How many in a round?</T>
          <TextInput
            autoFocus
            selectTextOnFocus
            accessibilityLabel="Count in a round"
            keyboardType="number-pad"
            maxLength={4}
            value={text}
            onChangeText={(v) => setText(v.replace(/\D/g, ''))}
            onSubmitEditing={save}
            style={{ height: 76, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.goldSoft, color: colors.goldBright, fontFamily: fonts.bold, fontSize: 40, textAlign: 'center' }}
          />
          <T v="bodySm" color={valid ? colors.textMuted : colors.ember} style={{ textAlign: 'center' }}>
            {valid ? 'Changing it starts your count again' : `Enter a number from 1 to ${MAX_TARGET}`}
          </T>
          <GoldButton label="Set count" onPress={save} />
        </Card>
      </View>
    </Modal>
  );
}

function Beads({ t, dhikr, onNext }: { t: TasbihState; dhikr: (typeof DHIKR)[number]; onNext: () => void }) {
  return (
    <>
      <LinearGradient colors={['#17233D', '#0B1120']} style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.glassStroke }}>
        {t.ready ? <TasbihStrand type={t.bead} target={t.target} total={t.total} onNext={onNext} onUndo={t.undo} /> : null}
        <View pointerEvents="none" style={{ position: 'absolute', left: 18, top: 0, bottom: 0, width: 124, justifyContent: 'center', gap: 4 }}>
          <T v="displayHero" style={{ fontSize: 64, lineHeight: 72, fontVariant: ['tabular-nums'] }}>{t.count}</T>
          <T v="bodyMd" color={colors.textMuted}>of {t.target}</T>
          {t.total >= t.target ? <T v="bodySm" color={colors.emeraldBright}>{Math.floor(t.total / t.target)} full round{t.total >= t.target * 2 ? 's' : ''}</T> : null}
          <T v="arabic" color={colors.gold} style={{ fontSize: 20, lineHeight: 36, marginTop: 12, textAlign: 'left' }}>{dhikr.arabic}</T>
        </View>
        <View style={{ position: 'absolute', left: 14, bottom: 14 }}>
          <IconButton icon="refresh" onPress={() => t.set({ total: 0 })} />
        </View>
      </LinearGradient>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {BEAD_TYPES.map((b) => {
            const active = b.id === t.bead.id;
            return (
              <Pressable
                key={b.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => t.set({ bead: b.id })}
                style={{ width: 78, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: radius.md, borderWidth: 1, borderColor: active ? colors.gold : 'transparent', backgroundColor: active ? colors.goldSoft : 'transparent' }}
              >
                <Image source={b.beads[0]} style={{ width: 38, height: 38 }} />
                <T v="bodySm" color={active ? colors.text : colors.textMuted} style={{ fontSize: 11, lineHeight: 15 }} numberOfLines={1}>{b.name}</T>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </>
  );
}

export default function Tasbih() {
  const t = useTasbih();
  const { markTasbih } = useDevotion();
  const [today, setToday] = useState(340);
  const [settings, setSettings] = useState(false);
  const [editing, setEditing] = useState(false);
  const dhikr = DHIKR.find((d) => d.id === t.dhikr) ?? DHIKR[0];
  const beads = t.mode === 'beads';

  const tap = () => {
    t.next();
    markTasbih();
    setToday((n) => n + 1);
  };

  const top = (
    <>
      <AppHeader back subtitle="Tasbih" right={<IconButton icon="tune-variant" onPress={() => setSettings(true)} />} />
      <Row gap={4} style={{ padding: 4, borderRadius: radius.full, backgroundColor: colors.glass1, borderWidth: 1, borderColor: colors.glassStroke }}>
        {MODES.map((m) => {
          const active = t.mode === m.id;
          return (
            <Pressable key={m.id} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => t.set({ mode: m.id })} style={{ flex: 1 }}>
              <LinearGradient colors={active ? m.colors : ['transparent', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, height: 42, borderRadius: radius.full }}>
                <Icon name={m.icon} size={20} color={active ? '#fff' : colors.textMuted} />
                <T v="bodyMd" color={active ? '#fff' : colors.textMuted} style={{ fontFamily: fonts.semibold }}>{m.label}</T>
              </LinearGradient>
            </Pressable>
          );
        })}
      </Row>
      <Row gap={8}>
        {t.presets.map((n) => {
          const active = t.target === n;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={active ? `Change ${n}` : `Count to ${n}`}
              onPress={() => (active ? setEditing(true) : t.set({ target: n, total: 0 }))}
              style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, height: 38, borderRadius: radius.full, borderWidth: 1, borderColor: active ? colors.gold : colors.glassStrokeStrong, backgroundColor: active ? colors.gold : colors.glass1 }}
            >
              <T v="bodyMd" color={active ? colors.onGold : colors.textMuted} style={{ fontFamily: fonts.bold }}>{n}</T>
              {active ? <Icon name="pencil" size={14} color={colors.onGold} /> : null}
            </Pressable>
          );
        })}
      </Row>
      {settings ? <SettingsSheet t={t} onClose={() => setSettings(false)} /> : null}
      {editing ? <CountEditor t={t} onClose={() => setEditing(false)} /> : null}
    </>
  );

  if (beads) {
    return (
      <Screen scroll={false}>
        <View style={{ flex: 1, gap: 10, marginBottom: -space.xl }}>
          {top}
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {DHIKR.map((d) => (
                <Chip key={d.id} label={d.title} active={d.id === dhikr.id} onPress={() => t.set({ dhikr: d.id, total: 0 })} />
              ))}
            </ScrollView>
          </View>
          <Beads t={t} dhikr={dhikr} onNext={tap} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      {top}

      <View style={{ alignItems: 'center', paddingVertical: space.md }}>
        <Pressable onPress={tap} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }] })}>
          <Ring value={t.count / t.target} size={250} stroke={14}>
            <View style={{ width: 196, height: 196, borderRadius: 98, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.glassStrokeStrong, alignItems: 'center', justifyContent: 'center' }}>
              <Row gap={4}>
                <Icon name="gesture-tap" size={14} color={colors.textMuted} />
                <T v="labelXs" color={colors.textMuted}>Tap to recite</T>
              </Row>
              <T v="displayHero" style={{ fontSize: 56, lineHeight: 64, fontVariant: ['tabular-nums'] }}>
                {t.count}
                <T v="headlineMd" color={colors.textMuted}> /{t.target}</T>
              </T>
            </View>
          </Ring>
        </Pressable>
        <View style={{ position: 'absolute', right: 0, bottom: space.md }}>
          <IconButton icon="refresh" onPress={() => t.set({ total: 0 })} />
        </View>
      </View>

      <Card variant="raised" style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pill label="Selected sacred dhikr" tone="gold" icon="circle-medium" />
          <Row gap={4}>
            <Icon name="volume-high" size={16} color={colors.text} />
            <T v="labelMd">Pronounce</T>
          </Row>
        </Row>
        <T v="arabic" color={colors.gold} style={{ textAlign: 'center' }}>{dhikr.arabic}</T>
        <T v="headlineSm" style={{ textAlign: 'center' }}>{dhikr.latin}</T>
        <T v="quote" color={colors.textMuted} style={{ textAlign: 'center' }}>“{dhikr.meaning}”</T>
        <Inset style={{ flexDirection: 'row', gap: 10 }}>
          <Icon name="star-four-points-outline" size={18} color={colors.gold} />
          <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }}>
            <T v="bodySm" color={colors.gold} style={{ fontFamily: fonts.semibold }}>Prophetic promise: </T>
            “{dhikr.promise}”
          </T>
        </Inset>
      </Card>

      <SectionHeader title="Treasures of Eternity" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {DHIKR.map((d) => (
          <Pressable
            key={d.id}
            onPress={() => t.set({ dhikr: d.id, total: 0 })}
            style={{
              width: 180,
              padding: space.md,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: d.id === dhikr.id ? colors.goldStroke : colors.glassStroke,
              backgroundColor: d.id === dhikr.id ? colors.glass2 : colors.glass1,
              gap: 4,
            }}
          >
            <T v="headlineSm">{d.title}</T>
            <T v="bodySm" color={colors.textMuted}>{d.sub}</T>
          </Pressable>
        ))}
      </ScrollView>

      <Card>
        <T v="labelXs" color={colors.textMuted}>Daily remembrance goal</T>
        <T v="headlineMd">
          {today} <T v="bodyMd" color={colors.textMuted}>/ {DAILY_GOAL} daily remembrances</T>
        </T>
        <ProgressBar value={today / DAILY_GOAL} tone="mixed" />
        <T v="bodySm" color={colors.textMuted}>{Math.round((today / DAILY_GOAL) * 100)}% of today’s goal</T>
      </Card>

      <Card onPress={() => router.push('/garden')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="sprout-outline" size={24} color={colors.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <Row gap={6}>
            <T v="headlineSm">Garden of Istighfar</T>
            <PremiumBadge feature="garden" />
          </Row>
          <T v="bodySm" color={colors.textMuted}>“Each pearl of remembrance becomes shade against the grave’s solitude.”</T>
        </View>
        <Icon name="chevron-right" size={20} color={colors.textFaint} />
      </Card>
    </Screen>
  );
}
