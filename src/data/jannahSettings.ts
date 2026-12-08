// Gates of Jannah settings (Tariq+): daily reminders for the target gate, plus
// tracking preferences. Saved on the device with Zustand.
//
// The evening check-in turns on by itself the first time a gate is targeted,
// unless the person has already changed it. Reminders mention the target gate,
// so they are re-scheduled whenever the target changes.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { IconName } from '@/components/ui';
import type { TimePreset } from '@/components/SettingsParts';
import * as Notifications from 'expo-notifications';
import { cancelReminder, canScheduleReminders } from '@/lib/dailyReminder';
import { planGateReminders, type DeedLog } from './gateSchedule';
import { gateById } from './gates';
import { PRAYERS } from './mock';
import { minutesToTime, timeToMinutes } from './tahajjud';

const prayer = (id: string) => timeToMinutes(PRAYERS.find((p) => p.id === id)!.time);

export type GateReminderId = 'intention' | 'checkin';
export type GateReminderKind = { id: GateReminderId; title: string; icon: IconName; tint: [string, string]; defaultTime: string; presets: TimePreset[]; text: (gate: string, daily: number) => { title: string; body: string } };

export const GATE_REMINDERS: GateReminderKind[] = [
  {
    id: 'intention',
    title: 'Morning intention',
    icon: 'white-balance-sunny',
    tint: ['#FDE68A', '#F59E0B'],
    defaultTime: minutesToTime(prayer('fajr') + 30),
    presets: [
      { label: 'After Fajr', time: minutesToTime(prayer('fajr') + 30) },
      { label: '07:30', time: '07:30' },
    ],
    text: (gate, daily) => ({ title: `Walking toward ${gate} 🌿`, body: `Set your intention for today’s ${daily} deed${daily === 1 ? '' : 's'}. Actions are judged by intentions.` }),
  },
  {
    id: 'checkin',
    title: 'Evening check-in',
    icon: 'weather-night',
    tint: ['#C4B5FD', '#7C3AED'],
    defaultTime: '21:00',
    presets: [
      { label: 'After Isha', time: minutesToTime(prayer('isha') + 30) },
      { label: '21:00', time: '21:00' },
    ],
    text: (gate) => ({ title: `${gate}: today’s deeds`, body: 'Tick off what you did today and keep your streak alive.' }),
  },
];

export type GateReminder = { enabled: boolean; time: string; touched: boolean; notificationId?: string };

type State = {
  gateId: string | null;
  /** Shift the Hijri date by a day to match local moon sighting (-1, 0 or +1). */
  hijriOffset: number;
  /** One-off reminders planned for the coming days (see gateSchedule.ts). */
  plannedIds: string[];
  reminders: Partial<Record<GateReminderId, GateReminder>>;
  autoReminders: boolean;
  reminderSound: boolean;
  dailyOnly: boolean;
  haptics: boolean;
};

type Actions = {
  reminder: (id: GateReminderId) => GateReminder;
  setReminder: (id: GateReminderId, patch: Partial<Pick<GateReminder, 'enabled' | 'time'>>) => Promise<void>;
  /** Called by JannahContext whenever the target gate changes (or is cleared). */
  onTargetChanged: (gateId: string | null) => Promise<void>;
  /** Makes sure reminders name the gate that is targeted now (e.g. one chosen before settings existed). */
  syncGate: (gateId: string | null) => void;
  setPref: <K extends 'autoReminders' | 'reminderSound' | 'dailyOnly' | 'haptics' | 'hijriOffset'>(key: K, value: State[K]) => void;
  /** Re-plan the next 14 days of reminders from what is due and already done. */
  replan: (gateId: string | null, log: DeedLog) => Promise<void>;
};

/** The words a gate reminder uses, and where tapping it goes: straight to today's deeds. */
export function gateReminderContent(id: GateReminderId, gateId: string) {
  const gate = gateById(gateId);
  if (!gate) return undefined;
  const daily = gate.deeds.filter((d) => d.frequency === 'daily').length || gate.deeds.length;
  return { ...kind(id).text(gate.name, daily), route: `/jannah?today=${id}` };
}

const kind = (id: GateReminderId) => GATE_REMINDERS.find((k) => k.id === id)!;
const off = (id: GateReminderId): GateReminder => ({ enabled: false, time: kind(id).defaultTime, touched: false });

export const useJannahSettings = create<State & Actions>()(
  persist(
    (set, get) => {
      // Saves a reminder's settings. The notifications themselves are planned day by day in
      // replan(), which JannahProvider calls when the log, target or settings change.
      const apply = async (id: GateReminderId, next: GateReminder) => {
        await cancelReminder(get().reminders[id]?.notificationId); // from the older daily-repeat version
        next.notificationId = undefined;
        if (next.enabled && canScheduleReminders) {
          const perm = await Notifications.requestPermissionsAsync().catch(() => null);
          if (!perm?.granted) next.enabled = false; // permission refused: don't show it as on
        }
        set((s) => ({ reminders: { ...s.reminders, [id]: next } }));
        return next;
      };
      let planning = Promise.resolve();

      return {
        gateId: null,
        hijriOffset: 0,
        plannedIds: [],
        reminders: {},
        autoReminders: true,
        reminderSound: true,
        dailyOnly: false,
        haptics: true,
        reminder: (id) => get().reminders[id] ?? off(id),
        setReminder: async (id, patch) => {
          await apply(id, { ...get().reminder(id), ...patch, touched: true });
        },
        onTargetChanged: async (gateId) => {
          set({ gateId });
          const checkin = get().reminder('checkin');
          if (gateId && get().autoReminders && !checkin.touched && !checkin.enabled) {
            await apply('checkin', { ...checkin, enabled: true, touched: true });
          }
        },
        syncGate: (gateId) => {
          if (get().gateId !== gateId) set({ gateId });
        },
        setPref: (key, value) => set({ [key]: value } as Partial<State>),
        replan: (gateId, log) => {
          // One plan at a time, so two quick ticks don't leave duplicate notifications.
          planning = planning.then(async () => {
            if (!canScheduleReminders) return;
            // Wait for saved settings, so the old plan is known and cancelled.
            if (!useJannahSettings.persist.hasHydrated()) await new Promise<void>((ok) => { const off = useJannahSettings.persist.onFinishHydration(() => { off(); ok(); }); });
            await Promise.all(get().plannedIds.map((id) => cancelReminder(id)));
            set({ plannedIds: [] });
            const gate = gateId ? gateById(gateId) : undefined;
            if (!gate) return;
            const perm = await Notifications.getPermissionsAsync().catch(() => null);
            if (!perm?.granted) return;
            const r = (id: GateReminderId) => (get().reminder(id).enabled ? get().reminder(id).time : undefined);
            const plan = planGateReminders(gate, { log, offset: get().hijriOffset }, { intention: r('intention'), checkin: r('checkin') });
            const ids: string[] = [];
            for (const p of plan) {
              const id = await Notifications.scheduleNotificationAsync({
                content: { title: p.title, body: p.body, sound: get().reminderSound, data: { route: p.route } },
                trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at },
              }).catch(() => undefined);
              if (id) ids.push(id);
            }
            set({ plannedIds: ids });
          });
          return planning;
        },
      };
    },
    {
      name: 'tariq.jannahSettings.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ gateId, reminders, autoReminders, reminderSound, dailyOnly, haptics, hijriOffset, plannedIds }) => ({ gateId, reminders, autoReminders, reminderSound, dailyOnly, haptics, hijriOffset, plannedIds }),
    },
  ),
);
