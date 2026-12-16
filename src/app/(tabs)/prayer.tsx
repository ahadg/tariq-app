// Prayer (free). Follows the clock: by day the five prayers lead and the Tahajjud
// banner comes last; from Isha to Fajr it comes first. Azkar fills the rest.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { AfterPrayerAzkar } from '@/components/AfterPrayerAzkar';
import { OnTimeAlerts } from '@/components/OnTimeAlerts';
import { PRAYER_ICONS } from '@/components/PrayerRow';
import { TahajjudBanner } from '@/components/TahajjudBanner';
import { AppHeader, Card, ClockTime, GoldButton, Icon, IconButton, ProgressBar, Row, Screen, T } from '@/components/ui';
import { PRAYERS } from '@/data/mock';
import { currentPlace, usePrayerSettings } from '@/data/prayerSettings';
import { sumCounts, useQada } from '@/data/qada';
import { usePrayerSetup } from '@/data/prayerSetup';
import { usePrayers } from '@/data/PrayerContext';
import { useHijri } from '@/data/hijriSetting';
import { formatHijri } from '@/lib/hijri';
import { formatMinutes } from '@/lib/prayerClock';
import { colors, radius, space } from '@/theme/tokens';
import { fmtTime } from '@/lib/timeFormat';

/** The open prayer (or the next one) and all five, in one card. */
function FivePrayers() {
  const { clock, states, fulfilled, active, markPrayed, unmarkPrayed } = usePrayers();
  const { current, next } = clock;
  const focus = active ?? next;

  return (
    <Card variant="gold" style={{ gap: space.md }}>
      <Row gap={12} style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T v="labelXs" color={colors.gold}>{active ? 'Now' : 'Next'}</T>
          <Row gap={8}>
            <T v="headlineLg">{focus.name}</T>
            <T v="arabic" color={colors.textMuted} style={{ fontSize: 18, lineHeight: 28 }}>{focus.arabic}</T>
          </Row>
          <T v="bodySm" color={colors.textMuted}>
            {active ? `${formatMinutes(clock.currentEndsIn)} left` : `${fmtTime(next.time)} · in ${formatMinutes(clock.nextIn)}`}
          </T>
        </View>
        {active ? (
          <GoldButton label="I prayed" icon="check" onPress={() => markPrayed(active.id)} />
        ) : current ? (
          <Row gap={6}>
            <Icon name="check-circle" size={18} color={colors.emeraldBright} />
            <T v="labelMd" color={colors.emeraldBright}>{current.name} prayed</T>
          </Row>
        ) : null}
      </Row>
      {active ? <ProgressBar value={clock.elapsed} height={4} /> : null}

      <Row gap={6}>
        {PRAYERS.map((p) => {
          const s = states[p.id];
          const tint = s === 'done' ? colors.emeraldBright : s === 'active' ? colors.gold : s === 'missed' ? colors.sand : colors.textFaint;
          return (
            <Pressable
              key={p.id}
              disabled={s === 'upcoming'}
              accessibilityRole="button"
              accessibilityLabel={`${p.name}, ${fmtTime(p.time)}, ${s === 'done' ? 'prayed' : s === 'upcoming' ? 'upcoming' : 'not logged'}`}
              onPress={() => (s === 'done' ? unmarkPrayed(p.id) : markPrayed(p.id))}
              style={{
                flex: 1,
                alignItems: 'center',
                gap: 4,
                paddingVertical: 10,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: s === 'done' ? colors.emeraldStroke : s === 'active' ? colors.gold : colors.glassStroke,
                backgroundColor: s === 'done' ? colors.emeraldSoft : s === 'active' ? colors.goldSoft : 'transparent',
              }}
            >
              <Icon name={s === 'done' ? 'check-circle' : PRAYER_ICONS[p.id]} size={20} color={tint} />
              <T v="labelMd" color={s === 'upcoming' ? colors.textMuted : colors.text} style={{ fontSize: 11, letterSpacing: 0 }} numberOfLines={1}>{p.name}</T>
              <ClockTime time={p.time} v="bodySm" color={colors.textMuted} style={{ fontSize: 11 }} />
            </Pressable>
          );
        })}
      </Row>
      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
        {fulfilled === 5 ? 'All five prayed today, alhamdulillah' : `${fulfilled} of 5 prayed · tap a prayer to log it`}
      </T>
    </Card>
  );
}

export default function PrayerScreen() {
  const { clock } = usePrayers();
  const { toHijri } = useHijri();
  const place = currentPlace(usePrayerSettings());
  const qadaOwed = useQada((q) => sumCounts(q.owed));
  // The first time Prayer opens, walk through the setup (location, method, Adhan, alarms).
  useEffect(() => {
    const check = () => {
      if (!usePrayerSetup.getState().done) router.push('/prayer-setup' as never);
    };
    if (usePrayerSetup.persist.hasHydrated()) check();
    else return usePrayerSetup.persist.onFinishHydration(check);
  }, []);

  return (
    <Screen fill>
      <AppHeader
        subtitle="Prayer"
        right={
          <Row gap={6}>
            <View>
              <IconButton icon="history" color={colors.gold} label={`Qada ledger, ${qadaOwed} owed`} onPress={() => router.push('/qada')} />
              {qadaOwed ? (
                <View pointerEvents="none" style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
                  <T v="labelXs" color={colors.onGold} style={{ fontSize: 9 }}>{qadaOwed > 99 ? '99+' : qadaOwed}</T>
                </View>
              ) : null}
            </View>
            <IconButton icon="cog-outline" label="Prayer and Adhan settings" onPress={() => router.push('/prayer-settings')} />
          </Row>
        }
      />
      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center', marginTop: -space.md }}>
        {formatHijri(toHijri(new Date()))} · {place.name}
      </T>

      {clock.isNight ? <TahajjudBanner /> : null}
      <FivePrayers />
      <OnTimeAlerts />

      <AfterPrayerAzkar />
      {clock.isNight ? null : <TahajjudBanner />}
    </Screen>
  );
}
