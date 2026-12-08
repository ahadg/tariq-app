// Khatam Quran settings sheet: reminders, plan length, rest days and where you are.
import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { useDevotion } from '@/data/DevotionContext';
import { endDate, formatDate, khatamStatus, MAX_DAYS, MIN_DAYS, PLAN_PRESETS, useKhatamSettings, WEEKDAYS } from '@/data/khatam';
import { PRAYERS } from '@/data/mock';
import { TOTAL_PAGES } from '@/data/quran';
import { minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { canScheduleReminders } from '@/lib/dailyReminder';
import { colors, fonts, radius } from '@/theme/tokens';
import { ReminderCard, SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { Icon, type IconName, Row, T } from './ui';

const clampDays = (n: number) => Math.max(MIN_DAYS, Math.min(MAX_DAYS, Math.round(n) || MIN_DAYS));

export function Step({ icon, label, onPress, size = 34 }: { icon: IconName; label: string; onPress: () => void; size?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: pressed ? colors.goldSoft : colors.glass1 })}>
      <Icon name={icon} size={size / 2} color={colors.text} />
    </Pressable>
  );
}

/** Weekday chips for rest days. */
export function RestDays({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <Row gap={6}>
      {WEEKDAYS.map((w, i) => {
        const on = value.includes(i);
        return (
          <Pressable key={w} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Rest on ${w}`} onPress={() => onChange(on ? value.filter((x) => x !== i) : value.length < 5 ? [...value, i] : value)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.md, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : 'transparent' }}>
            <T v="labelMd" color={on ? colors.gold : colors.textMuted}>{w.slice(0, 2)}</T>
          </Pressable>
        );
      })}
    </Row>
  );
}

/** Preset chips plus a custom number of days. */
export function DaysPicker({ days, onChange }: { days: number; onChange: (d: number) => void }) {
  const custom = !PLAN_PRESETS.includes(days);
  const [text, setText] = useState(String(days));
  const commit = (n: number) => {
    const v = clampDays(n);
    setText(String(v));
    onChange(v);
  };
  return (
    <View style={{ gap: 10 }}>
      <Row gap={6}>
        {PLAN_PRESETS.map((p) => (
          <Pressable key={p} accessibilityRole="radio" accessibilityState={{ selected: days === p }} onPress={() => commit(p)} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: days === p ? colors.gold : colors.glassStrokeStrong, backgroundColor: days === p ? colors.goldSoft : 'transparent' }}>
            <T v="headlineSm" color={days === p ? colors.gold : colors.text}>{p}</T>
            <T v="labelXs" color={colors.textFaint}>days</T>
          </Pressable>
        ))}
      </Row>
      <Row gap={10} style={{ padding: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: custom ? colors.gold : colors.glassStroke, backgroundColor: custom ? colors.goldSoft : colors.glass1 }}>
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>Custom</T>
          <T v="bodySm" color={colors.textMuted}>{MIN_DAYS} to {MAX_DAYS} days</T>
        </View>
        <Step icon="minus" label="One day less" onPress={() => commit(days - 1)} />
        <TextInput
          accessibilityLabel="Number of days"
          value={text}
          onChangeText={(t) => setText(t.replace(/[^0-9]/g, ''))}
          onEndEditing={() => commit(Number(text))}
          onSubmitEditing={() => commit(Number(text))}
          keyboardType="number-pad"
          maxLength={3}
          selectTextOnFocus
          style={{ width: 60, flexGrow: 0, textAlign: 'center', color: colors.text, fontFamily: fonts.semibold, fontSize: 20, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: colors.goldStroke }}
        />
        <Step icon="plus" label="One day more" onPress={() => commit(days + 1)} />
      </Row>
    </View>
  );
}


const prayer = (id: string) => timeToMinutes(PRAYERS.find((p) => p.id === id)!.time);

export function KhatamSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const d = useDevotion();
  const k = useKhatamSettings();
  const plan = d.plan;
  const [page, setPage] = useState('');
  if (!plan) return null;
  const st = khatamStatus(plan);
  const savePage = () => {
    const n = Number(page);
    if (page && n >= 1 && n <= TOTAL_PAGES) d.setPagesRead(n - 1);
    setPage('');
  };
  const on = (k.daily.enabled ? 1 : 0) + (k.catchUp.enabled ? 1 : 0);
  return (
    <Sheet visible={visible} onClose={onClose} icon="cog-outline" eyebrow="Khatam settings" title={on ? `${on} reminder${on > 1 ? 's' : ''} on` : 'Reminders and plan'}>
      <SheetLabel>Reminders</SheetLabel>
      <ReminderCard
        title="Daily reading"
        icon="book-open-page-variant"
        tint={['#6EE7B7', '#10B981']}
        enabled={k.daily.enabled}
        time={k.daily.time}
        presets={[
          { label: 'After Fajr', time: minutesToTime(prayer('fajr') + 20) },
          { label: 'Morning', time: '08:00' },
          { label: 'After Isha', time: minutesToTime(prayer('isha') + 30) },
        ]}
        onToggle={(v) => k.set({ daily: { ...k.daily, enabled: v } })}
        onTime={(time) => k.set({ daily: { ...k.daily, time } })}
      />
      <ReminderCard
        title="Evening catch-up"
        icon="weather-night"
        tint={['#FFE29A', '#D4A017']}
        enabled={k.catchUp.enabled}
        time={k.catchUp.time}
        presets={[
          { label: 'After Isha', time: minutesToTime(prayer('isha') + 60) },
          { label: 'Before bed', time: '22:30' },
        ]}
        onToggle={(v) => k.set({ catchUp: { ...k.catchUp, enabled: v } })}
        onTime={(time) => k.set({ catchUp: { ...k.catchUp, time } })}
      />
      <T v="bodySm" color={colors.textFaint}>Each reminder says how many pages are left and where you are. Days you have already read and rest days get none.</T>
      <ToggleRow icon="volume-high" title="Reminder sound" sub="Off shows a silent notification" value={k.sound} onChange={(v) => k.set({ sound: v })} />
      {!canScheduleReminders ? <T v="bodySm" color={colors.textFaint}>On the web preview reminders are saved only.</T> : null}

      <SheetLabel>Plan length</SheetLabel>
      <DaysPicker days={plan.days} onChange={(days) => d.editPlan({ days })} />
      <T v="bodySm" color={colors.textFaint}>Your progress stays. Finish {formatDate(endDate(plan))}, {st.target ? `${st.target} pages today` : 'nothing planned today'}.</T>

      <SheetLabel>Rest days</SheetLabel>
      <RestDays value={plan.restDays ?? []} onChange={(restDays) => d.editPlan({ restDays })} />

      <SheetLabel>Where I am</SheetLabel>
      <Row gap={10} style={{ padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
        <Icon name="bookmark-outline" size={20} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <T v="bodyMd">Next page: {st.page}</T>
          <T v="bodySm" color={colors.textMuted}>Read outside the app? Type the page you are on now.</T>
        </View>
        <TextInput
          accessibilityLabel="Page you are on"
          value={page}
          onChangeText={(t) => setPage(t.replace(/[^0-9]/g, ''))}
          onSubmitEditing={savePage}
          onEndEditing={savePage}
          placeholder={String(st.page)}
          placeholderTextColor={colors.textFaint}
          keyboardType="number-pad"
          maxLength={3}
          style={{ width: 64, flexGrow: 0, textAlign: 'center', color: colors.text, fontFamily: fonts.semibold, fontSize: 18, paddingVertical: 6, borderRadius: radius.md, borderWidth: 1, borderColor: colors.goldStroke }}
        />
      </Row>

      <Pressable
        accessibilityRole="button"
        onPress={() =>
          Alert.alert('Restart your khatam?', 'Your progress on this plan will be cleared.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Restart', style: 'destructive', onPress: () => { d.cancelPlan(); onClose(); } },
          ])
        }
        style={{ marginTop: 10, alignItems: 'center', paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.emberStroke }}
      >
        <T v="labelMd" color={colors.ember}>Restart plan</T>
      </Pressable>
    </Sheet>
  );
}
