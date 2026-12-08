// Azkar settings sheet: daily reminders per set, reading and counting preferences.
import { Pressable, View } from 'react-native';
import { AZKAR } from '@/data/azkar';
import { ARABIC_SIZES, REMINDER_SETS, useAzkarSettings, type ArabicSize, type ReminderSet } from '@/data/azkarSettings';
import { canScheduleReminders } from '@/lib/dailyReminder';
import { colors, radius } from '@/theme/tokens';
import { ListenPicker } from './ReaderSettings';
import { ReminderCard, SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { Icon, T } from './ui';

const TINTS: Record<string, [string, string]> = {
  morning: ['#FDBA74', '#F59E0B'],
  evening: ['#F9A8D4', '#A78BFA'],
  sleep: ['#93C5FD', '#6366F1'],
};

function AzkarReminder({ set }: { set: ReminderSet }) {
  const s = useAzkarSettings();
  const r = s.reminder(set.id);
  return (
    <ReminderCard
      title={set.title}
      icon={AZKAR.find((c) => c.id === set.id)?.icon ?? 'bell-outline'}
      tint={TINTS[set.id] ?? [colors.goldBright, colors.gold]}
      enabled={r.enabled}
      time={r.time}
      presets={set.presets}
      onToggle={(v) => s.setReminder(set.id, { enabled: v })}
      onTime={(time) => s.setReminder(set.id, { time })}
    />
  );
}

export function AzkarSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useAzkarSettings();
  const on = REMINDER_SETS.filter((r) => s.reminder(r.id).enabled).length;

  return (
    <Sheet visible={visible} onClose={onClose} icon="cog-outline" eyebrow="Azkar settings" title={on ? `${on} daily reminder${on > 1 ? 's' : ''} on` : 'Reminders and reading'}>
      <SheetLabel>Daily reminders</SheetLabel>
      {REMINDER_SETS.map((set) => (
        <AzkarReminder key={set.id} set={set} />
      ))}
      <ToggleRow icon="bell-ring-outline" title="Remind me when I start a set" sub="Turns on a reminder the first time you read morning, evening or sleep azkar" value={s.autoReminders} onChange={(v) => s.setPref('autoReminders', v)} />
      <ToggleRow icon="volume-high" title="Reminder sound" sub="Off shows a silent notification" value={s.reminderSound} onChange={(v) => s.setPref('reminderSound', v)} />
      {!canScheduleReminders ? <T v="bodySm" color={colors.textFaint}>On the web preview reminders are saved only. On the phone they arrive as daily notifications.</T> : null}

      <SheetLabel>Reading</SheetLabel>
      <View style={{ gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="format-size" size={20} color={colors.gold} />
          <T v="bodyMd" style={{ flex: 1 }}>Arabic text size</T>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(Object.keys(ARABIC_SIZES) as ArabicSize[]).map((k) => {
            const active = s.arabicSize === k;
            return (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: active }} accessibilityLabel={`${k} Arabic text`} onPress={() => s.setPref('arabicSize', k)} style={{ flex: 1, height: 64, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: active ? colors.gold : colors.glassStrokeStrong, backgroundColor: active ? colors.goldSoft : 'transparent' }}>
                <T v="arabic" color={active ? colors.goldBright : colors.textMuted} style={{ fontSize: ARABIC_SIZES[k].fontSize, lineHeight: ARABIC_SIZES[k].fontSize + 10 }}>ذِكْر</T>
                <T v="labelXs" color={active ? colors.gold : colors.textFaint} style={{ fontSize: 9 }}>{k}</T>
              </Pressable>
            );
          })}
        </View>
      </View>
      <ToggleRow icon="alphabetical-variant" title="Show transliteration" sub="How to pronounce each dhikr" value={s.showTransliteration} onChange={(v) => s.setPref('showTransliteration', v)} />
      <ToggleRow icon="translate" title="Show translation" sub="The English meaning under the Arabic" value={s.showTranslation} onChange={(v) => s.setPref('showTranslation', v)} />

      <SheetLabel>Listening</SheetLabel>
      <T v="bodySm" color={colors.textFaint}>For the Quranic azkar (Ayat al-Kursi and the last three surahs). Shared with the Quran reader.</T>
      <ListenPicker />

      <SheetLabel>Counting</SheetLabel>
      <ToggleRow icon="vibrate" title="Vibrate on each count" sub="A light tap, and a stronger one when a dhikr is complete" value={s.haptics} onChange={(v) => s.setPref('haptics', v)} />
    </Sheet>
  );
}
