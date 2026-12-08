// Gates of Jannah settings sheet: daily reminders for the target gate and
// tracking preferences.
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { gateById } from '@/data/gates';
import { useJannah } from '@/data/JannahContext';
import { useDarajat } from '@/data/darajat';
import { GATE_REMINDERS, useJannahSettings } from '@/data/jannahSettings';
import { lastThird, minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { PRAYERS } from '@/data/mock';
import { canScheduleReminders } from '@/lib/dailyReminder';
import { hijriOn } from '@/data/gateSchedule';
import { HIJRI_MONTHS } from '@/lib/hijri';
import { colors, fonts, radius } from '@/theme/tokens';
import { ReminderCard, SheetLabel, ToggleRow } from './SettingsParts';
import { Sheet } from './Sheet';
import { Icon, T } from './ui';

export function JannahSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const j = useJannah();
  const s = useJannahSettings();
  const darajat = useDarajat();
  const isha = timeToMinutes(PRAYERS.find((p) => p.id === 'isha')!.time);
  const gate = j.targetGate ? gateById(j.targetGate) : undefined;
  useEffect(() => {
    if (visible) s.syncGate(j.targetGate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, j.targetGate]);
  const on = (gate ? GATE_REMINDERS.filter((k) => s.reminder(k.id).enabled).length : 0) + (darajat.duaReminder.enabled ? 1 : 0);

  return (
    <Sheet visible={visible} onClose={onClose} icon="cog-outline" eyebrow="Gates of Jannah settings" title={on ? `${on} daily reminder${on > 1 ? 's' : ''} on` : 'Reminders and tracking'}>
      <SheetLabel>Target gate</SheetLabel>
      {gate ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: `${gate.color}88`, backgroundColor: `${gate.color}14` }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: `${gate.color}33` }}>
            <Icon name={gate.icon} size={22} color={gate.color} />
          </View>
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{gate.name}</T>
            <T v="bodySm" color={colors.textMuted}>{gate.meaning}</T>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Stop targeting this gate" onPress={() => j.setTargetGate(null)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
            <T v="labelMd" color={colors.textMuted}>Clear</T>
          </Pressable>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.goldStroke }}>
          <Icon name="target" size={20} color={colors.gold} />
          <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }}>Pick a gate and tap “Target” to get daily reminders for its deeds.</T>
        </View>
      )}

      <SheetLabel>Daily reminders</SheetLabel>
      {gate ? (
        GATE_REMINDERS.map((k) => {
          const r = s.reminder(k.id);
          return <ReminderCard key={k.id} title={k.title} icon={k.icon} tint={k.tint} enabled={r.enabled} time={r.time} presets={k.presets} onToggle={(v) => s.setReminder(k.id, { enabled: v })} onTime={(time) => s.setReminder(k.id, { time })} />;
        })
      ) : (
        <T v="bodySm" color={colors.textFaint}>Gate reminders appear here once you target a gate.</T>
      )}
      <ReminderCard
        title="Ask for Al-Firdaus"
        icon="hands-pray"
        tint={['#FFE29A', '#D4A017']}
        enabled={darajat.duaReminder.enabled}
        time={darajat.duaReminder.time}
        presets={[
          { label: 'After Isha', time: minutesToTime(isha + 30) },
          { label: 'Last third', time: lastThird().start },
        ]}
        onToggle={(v) => darajat.setDuaReminder({ enabled: v }, s.reminderSound)}
        onTime={(time) => darajat.setDuaReminder({ time }, s.reminderSound)}
      />
      {gate ? <T v="bodySm" color={colors.textFaint}>Reminders follow each deed’s own days. Fasts get a heads-up the evening before, and anything you have already ticked is left out.</T> : null}
      <ToggleRow icon="bell-ring-outline" title="Remind me when I target a gate" sub="Turns on the evening check-in the first time you choose a gate" value={s.autoReminders} onChange={(v) => s.setPref('autoReminders', v)} />
      <ToggleRow icon="volume-high" title="Reminder sound" sub="Off shows a silent notification" value={s.reminderSound} onChange={(v) => s.setPref('reminderSound', v)} />
      {!canScheduleReminders ? <T v="bodySm" color={colors.textFaint}>On the web preview reminders are saved only. On the phone they arrive as daily notifications.</T> : null}

      <SheetLabel>Tracking</SheetLabel>
      <ToggleRow icon="calendar-today" title="Daily deeds only" sub="Hide weekly and occasional deeds from the list" value={s.dailyOnly} onChange={(v) => s.setPref('dailyOnly', v)} />
      <View style={{ gap: 8, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="moon-waxing-crescent" size={20} color={colors.gold} />
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>Hijri date</T>
            <T v="bodySm" color={colors.textMuted}>
              Today is {(() => { const h = hijriOn(new Date(), s.hijriOffset); return `${h.day} ${HIJRI_MONTHS[h.month - 1].en} ${h.year}`; })()}. Adjust it if your local moon sighting differs, so White Days and Arafah land on the right day.
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[-1, 0, 1].map((o) => (
            <Pressable key={o} accessibilityRole="radio" accessibilityState={{ selected: s.hijriOffset === o }} onPress={() => s.setPref('hijriOffset', o)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: s.hijriOffset === o ? colors.gold : colors.glassStrokeStrong, backgroundColor: s.hijriOffset === o ? colors.goldSoft : 'transparent' }}>
              <T v="labelMd" color={s.hijriOffset === o ? colors.gold : colors.textMuted}>{o === 0 ? 'As shown' : o < 0 ? '−1 day' : '+1 day'}</T>
            </Pressable>
          ))}
        </View>
      </View>
      <ToggleRow icon="vibrate" title="Vibrate when I tick a deed" sub="A light tap for each deed, a stronger one when you target a gate" value={s.haptics} onChange={(v) => s.setPref('haptics', v)} />
    </Sheet>
  );
}
