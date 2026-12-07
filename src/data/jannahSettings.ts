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
import { cancelReminder, canScheduleReminders, scheduleDaily } from '@/lib/dailyReminder';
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
  setPref: <K extends 'autoReminders' | 'reminderSound' | 'dailyOnly' | 'haptics'>(key: K, value: State[K]) => void;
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
      // Schedule one reminder for the current target. With no target, nothing is scheduled.
      const apply = async (id: GateReminderId, next: GateReminder) => {
        await cancelReminder(get().reminders[id]?.notificationId);
        next.notificationId = undefined;
        const gate = get().gateId ? gateById(get().gateId!) : undefined;
        if (next.enabled && gate) {
          const daily = gate.deeds.filter((d) => d.frequency === 'daily').length || gate.deeds.length;
          const t = kind(id).text(gate.name, daily);
          next.notificationId = await scheduleDaily(next.time, { ...t, sound: get().reminderSound, route: `/jannah?today=${id}` });
          // On the phone, if permission was refused, don't show the reminder as on.
          if (canScheduleReminders && !next.notificationId) next.enabled = false;
        }
        set((s) => ({ reminders: { ...s.reminders, [id]: next } }));
        return next;
      };
      const rescheduleAll = () => GATE_REMINDERS.forEach((k) => get().reminders[k.id]?.enabled && apply(k.id, { ...get().reminder(k.id) }));

      return {
        gateId: null,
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
          rescheduleAll();
        },
        syncGate: (gateId) => {
          if (get().gateId === gateId) return;
          set({ gateId });
          rescheduleAll();
        },
        setPref: (key, value) => {
          set({ [key]: value } as Partial<State>);
          if (key === 'reminderSound') rescheduleAll();
        },
      };
    },
    {
      name: 'tariq.jannahSettings.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ gateId, reminders, autoReminders, reminderSound, dailyOnly, haptics }) => ({ gateId, reminders, autoReminders, reminderSound, dailyOnly, haptics }),
    },
  ),
);
