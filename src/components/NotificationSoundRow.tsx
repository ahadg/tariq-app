// The notification sound, shown in Me, and the sheet to listen and choose another.
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { NOTIFICATION_SOUNDS, useChosenSound, useNotificationSound } from '@/data/notificationSound';
import { colors, fonts, radius } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { Icon, T } from './ui';

export function NotificationSoundRow() {
  const [open, setOpen] = useState(false);
  const chosen = useChosenSound();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Notification sound: ${chosen.title}. Change`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft, opacity: pressed ? 0.75 : 1 })}
      >
        <Icon name="bell-ring-outline" size={22} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <T v="bodySm" color={colors.textMuted}>Notification sound</T>
          <T v="bodyMd" numberOfLines={1} style={{ fontFamily: fonts.semibold }}>{chosen.title}</T>
        </View>
        <T v="labelMd" color={colors.gold}>Change</T>
      </Pressable>
      {open ? <SoundSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function SoundSheet({ onClose }: { onClose: () => void }) {
  const { sound, set } = useNotificationSound();
  const player = useAudioPlayer(null);
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);
  return (
    <Sheet visible onClose={onClose} icon="bell-ring-outline" eyebrow="Me" title="Notification sound">
      {NOTIFICATION_SOUNDS.map((s) => {
        const on = s.id === sound;
        return (
          <Pressable
            key={s.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${s.title}. ${s.note}`}
            onPress={() => {
              player.pause();
              if (s.preview) {
                player.replace(s.preview);
                player.play();
              }
              if (!on) set(s.id);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStroke, backgroundColor: on ? colors.goldSoft : colors.glass1 }}
          >
            <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={on ? colors.gold : colors.textMuted} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: on ? fonts.semibold : fonts.regular }}>{s.title}</T>
              <T v="bodySm" color={colors.textMuted}>{s.note}</T>
            </View>
            {s.preview ? <Icon name="volume-high" size={20} color={colors.gold} /> : null}
          </Pressable>
        );
      })}
      <T v="bodySm" color={colors.textFaint}>Tap a sound to hear it and use it for your reminders. The Adhan and your wake-up alarms keep their own sounds, and friend streak updates use the Tariq chime.</T>
    </Sheet>
  );
}
