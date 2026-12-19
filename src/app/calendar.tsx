// Hijri calendar + upcoming Islamic events (free).
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppHeader, Card, Icon, IconButton, Inset, Pill, Row, Screen, SectionHeader, T } from '@/components/ui';
import { HijriDateSetting } from '@/components/HijriDateSetting';
import { useHijri } from '@/data/hijriSetting';
import { HIJRI_MONTHS, noFasting } from '@/lib/hijri';
import { colors, fonts, radius, space } from '@/theme/tokens';

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmtG = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', opts);

export default function CalendarScreen() {
  const { eventsInMonth, fromHijri, monthLength, sunnahFast, toHijri, upcomingEvents } = useHijri();
  const today = useMemo(() => new Date(), []);
  const todayH = toHijri(today);
  const [view, setView] = useState({ year: todayH.year, month: todayH.month });
  const [selected, setSelected] = useState(today);

  const length = monthLength(view.year, view.month);
  const first = fromHijri({ year: view.year, month: view.month, day: 1 });
  const lead = first.getDay();
  const events = eventsInMonth(view.year, view.month);
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  // One row per week. Wrapping cells of 100/7 % dropped Saturday to the next line on some screen widths.
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  const shift = (delta: number) =>
    setView((v) => {
      let m = v.month + delta;
      let y = v.year;
      if (m < 1) { m = 12; y -= 1; }
      if (m > 12) { m = 1; y += 1; }
      return { year: y, month: m };
    });

  const selH = toHijri(selected);
  const selEvent = eventsInMonth(selH.year, selH.month).find((e) => e.day === selH.day);
  const selFast = sunnahFast(selected);
  const last = fromHijri({ year: view.year, month: view.month, day: length });

  return (
    <Screen>
      <AppHeader back subtitle="Hijri Calendar" />

      <Card variant="raised" style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton icon="chevron-left" onPress={() => shift(-1)} />
          <View style={{ alignItems: 'center' }}>
            <T v="arabic" style={{ fontSize: 22, lineHeight: 32 }} color={colors.gold}>{HIJRI_MONTHS[view.month - 1].ar}</T>
            <T v="headlineSm">{HIJRI_MONTHS[view.month - 1].en} {view.year}</T>
            <T v="bodySm" color={colors.textMuted}>
              {fmtG(first, { day: 'numeric', month: 'short' })} – {fmtG(last, { day: 'numeric', month: 'short', year: 'numeric' })}
            </T>
          </View>
          <IconButton icon="chevron-right" onPress={() => shift(1)} />
        </Row>

        <Row gap={0}>
          {WEEK.map((w) => (
            <T key={w} v="labelXs" color={w === 'Fri' ? colors.gold : colors.textMuted} style={{ flex: 1, textAlign: 'center' }}>{w}</T>
          ))}
        </Row>

        {weeks.map((week, w) => (
        <View key={w} style={{ flexDirection: 'row' }}>
          {week.map((day, i) => {
            if (day == null) return <View key={`e${i}`} style={{ flex: 1, aspectRatio: 1 }} />;
            const g = fromHijri({ year: view.year, month: view.month, day });
            const isToday = g.toDateString() === today.toDateString();
            const isSel = g.toDateString() === selected.toDateString();
            const ev = events.find((e) => e.day === day);
            const white = day >= 13 && day <= 15 && !noFasting({ year: view.year, month: view.month, day });
            return (
              <Pressable key={day} onPress={() => setSelected(g)} style={{ flex: 1, aspectRatio: 1, padding: 2 }}>
                <View
                  style={{
                    flex: 1,
                    borderRadius: radius.md,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isSel ? colors.gold : isToday ? colors.goldSoft : white ? 'rgba(255,255,255,0.05)' : 'transparent',
                    borderWidth: isToday && !isSel ? 1 : 0,
                    borderColor: colors.gold,
                  }}
                >
                  <T v="bodyMd" color={isSel ? colors.onGold : colors.text} style={{ fontFamily: fonts.semibold }}>{day}</T>
                  <T v="labelXs" color={isSel ? 'rgba(7,11,20,0.6)' : colors.textFaint} style={{ fontSize: 9 }}>{g.getDate()}</T>
                  {ev ? <View style={{ position: 'absolute', bottom: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: ev.major ? colors.emeraldBright : colors.gold }} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        ))}

        <Row gap={12} style={{ flexWrap: 'wrap' }}>
          <Row gap={4}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.emeraldBright }} /><T v="bodySm" color={colors.textMuted}>Major event</T></Row>
          <Row gap={4}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold }} /><T v="bodySm" color={colors.textMuted}>Event</T></Row>
          <Row gap={4}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)' }} /><T v="bodySm" color={colors.textMuted}>White days</T></Row>
        </Row>
      </Card>

      <Inset>
        <T v="labelXs" color={colors.gold}>{fmtG(selected, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</T>
        <T v="headlineSm">{selH.day} {HIJRI_MONTHS[selH.month - 1].en} {selH.year} AH</T>
        {selEvent ? <Pill label={selEvent.name} tone={selEvent.major ? 'emerald' : 'gold'} icon={selEvent.icon} /> : null}
        {selFast ? (
          <Row gap={6}>
            <Icon name="silverware-variant" size={16} color={colors.emeraldBright} />
            <T v="bodySm" color={colors.emeraldBright}>Sunnah fast: {selFast}</T>
          </Row>
        ) : (
          <T v="bodySm" color={colors.textMuted}>No special fast on this day.</T>
        )}
      </Inset>

      <HijriDateSetting />

      <SectionHeader title="Upcoming Islamic events" subtitle="Dates are calculated and may shift by a day with moon sighting" />
      {upcomingEvents(today).map((e) => (
        <Card key={e.id} variant={e.major ? 'emerald' : 'glass'} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: e.major ? colors.emeraldSoft : colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={e.icon} size={22} color={e.major ? colors.emeraldBright : colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{e.name} <T v="bodySm" color={colors.textMuted}>{e.arabic}</T></T>
            <T v="bodySm" color={colors.textMuted}>
              {e.day} {HIJRI_MONTHS[e.month - 1].en} · {fmtG(e.date, { day: 'numeric', month: 'short', year: 'numeric' })}
            </T>
            <T v="bodySm" color={colors.textFaint}>{e.note}</T>
          </View>
          <View style={{ alignItems: 'center' }}>
            <T v="headlineSm" color={e.major ? colors.emeraldBright : colors.gold}>{e.inDays}</T>
            <T v="labelXs" color={colors.textMuted}>days</T>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
