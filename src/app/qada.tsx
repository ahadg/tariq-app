// Tariq+ · Qada ledger. Missed obligatory prayers per prayer: add the ones you owe,
// tick them off as you make them up, and see your progress over time.
import { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { AppHeader, Card, Chip, GhostButton, Icon, type IconName, Inset, ProgressBar, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PRAYERS } from '@/data/mock';
import { madeUpByDay, QADA_PRAYERS, type QadaPrayer, sumCounts, useQada } from '@/data/qada';
import { PremiumGate } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const NAME = Object.fromEntries(PRAYERS.map((p) => [p.id, p.name])) as Record<QadaPrayer, string>;
const BULK = [1, 7, 30, 365];
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function RoundButton({ icon, label, onPress, color, disabled }: { icon: IconName; label: string; onPress: () => void; color: string; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: `${color}66`, backgroundColor: pressed ? `${color}33` : `${color}1A`, opacity: disabled ? 0.35 : 1 })}
    >
      <Icon name={icon} size={20} color={color} />
    </Pressable>
  );
}

export default function Qada() {
  const { owed, madeUp, log, add, makeUp, remove, undo, auto, setAuto, autoFrom } = useQada();
  const [bulk, setBulk] = useState(1);
  const [editing, setEditing] = useState(false);
  const totalOwed = sumCounts(owed);
  const totalMade = sumCounts(madeUp);
  const ever = totalOwed + totalMade;
  const days = madeUpByDay(log, 14);
  const maxDay = Math.max(1, ...days.map((d) => d.n));
  const week = days.slice(-7).reduce((a, d) => a + d.n, 0);
  const recent = [...log].reverse().slice(0, 8);

  return (
    <PremiumGate feature="advancedLedger" subtitle="Qada ledger">
      <Screen>
        <AppHeader back subtitle="Qada ledger" right={log.length ? <GhostButton label="Undo" icon="undo-variant" onPress={undo} /> : undefined} />

        <Card variant="ember" style={{ gap: space.md }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View>
              <T v="labelXs" color={colors.textMuted}>Still owed</T>
              <T v="displayHero" color={totalOwed ? colors.goldBright : colors.emeraldBright}>{totalOwed}</T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T v="labelXs" color={colors.textMuted}>Made up</T>
              <T v="headlineLg" color={colors.emeraldBright}>{totalMade}</T>
              <T v="bodySm" color={colors.textMuted}>{week} this week</T>
            </View>
          </Row>
          <ProgressBar value={ever ? totalMade / ever : 0} tone="mixed" height={8} />
          <T v="bodySm" color={colors.textMuted}>
            {ever === 0
              ? 'Add the prayers you missed, then tick each one off as you pray it.'
              : totalOwed === 0
                ? 'Alhamdulillah, your ledger is clear.'
                : `${Math.round((totalMade / ever) * 100)}% repaid. A few each day adds up.`}
          </T>
        </Card>

        <Row gap={12} style={{ padding: space.md, borderRadius: radius.lg, backgroundColor: colors.glass1, borderWidth: 1, borderColor: colors.glassStroke }}>
          <Icon name="clock-alert-outline" size={22} color={auto ? colors.gold : colors.textMuted} />
          <View style={{ flex: 1 }}>
            <T v="bodyMd">Add missed prayers for me</T>
            <T v="bodySm" color={colors.textMuted}>
              {auto
                ? `When a prayer's time ends and it isn't logged, it's added here. Logging it later that day counts it as made up.${autoFrom && autoFrom > localDay() ? ' Starts tomorrow.' : ''}`
                : 'Off. Add missed prayers yourself.'}
            </T>
          </View>
          <Switch accessibilityLabel="Add missed prayers automatically" value={auto} onValueChange={setAuto} trackColor={{ true: colors.gold, false: '#333' }} />
        </Row>

        <SectionHeader
          title="By prayer"
          subtitle={editing ? 'Add missed prayers or fix a wrong count' : 'Tap ✓ each time you make one up'}
          right={<GhostButton label={editing ? 'Done' : 'Add missed'} icon={editing ? 'check' : 'plus'} tone="gold" onPress={() => setEditing((e) => !e)} />}
        />
        {editing ? (
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <T v="labelMd" color={colors.textMuted}>Add at a time:</T>
            {BULK.map((n) => (
              <Chip key={n} label={n === 1 ? '1' : n === 7 ? '1 week' : n === 30 ? '1 month' : '1 year'} active={bulk === n} onPress={() => setBulk(n)} />
            ))}
          </Row>
        ) : null}
        <Card style={{ gap: 4 }}>
          {QADA_PRAYERS.map((p, i) => {
            const all = owed[p] + madeUp[p];
            return (
              <View key={p} style={{ gap: 6, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: colors.glassStroke }}>
                <Row gap={10}>
                  <View style={{ flex: 1 }}>
                    <T v="headlineSm">{NAME[p]}</T>
                    <T v="bodySm" color={colors.textMuted}>{madeUp[p]} made up{all ? ` of ${all}` : ''}</T>
                  </View>
                  {editing ? (
                    <RoundButton icon="minus" label={`Remove one ${NAME[p]} added by mistake`} color={colors.textMuted} disabled={!owed[p]} onPress={() => remove(p)} />
                  ) : null}
                  <T v="headlineMd" color={owed[p] ? colors.goldBright : colors.emeraldBright} style={{ minWidth: 44, textAlign: 'center', fontFamily: fonts.bold, fontVariant: ['tabular-nums'] }}>{owed[p]}</T>
                  {editing ? (
                    <RoundButton icon="plus" label={`Add ${bulk} missed ${NAME[p]}`} color={colors.gold} onPress={() => add(p, bulk)} />
                  ) : (
                    <RoundButton icon="check" label={`Made up one ${NAME[p]}`} color={colors.emeraldBright} disabled={!owed[p]} onPress={() => makeUp(p)} />
                  )}
                </Row>
                {all ? <ProgressBar value={madeUp[p] / all} tone="emerald" height={4} /> : null}
              </View>
            );
          })}
        </Card>

        <SectionHeader title="Last 14 days" subtitle="Prayers made up each day" />
        <Card>
          <Row gap={4} style={{ alignItems: 'flex-end', height: 90 }}>
            {days.map((d) => (
              <View key={d.key} style={{ flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end', height: '100%' }}>
                {d.n ? <T v="labelXs" color={colors.textMuted} style={{ fontSize: 9 }}>{d.n}</T> : null}
                <View style={{ width: '70%', height: Math.max(3, (d.n / maxDay) * 60), borderRadius: radius.sm, backgroundColor: d.n ? colors.emerald : 'rgba(255,255,255,0.08)' }} />
              </View>
            ))}
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="labelXs" color={colors.textFaint}>{days[0].date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</T>
            <T v="labelXs" color={colors.textFaint}>Today</T>
          </Row>
        </Card>

        {recent.length ? (
          <>
            <SectionHeader title="Recent" />
            <Card style={{ gap: 2 }}>
              {recent.map((e, i) => (
                <Row key={`${e.at}-${e.prayer}-${i}`} gap={10} style={{ paddingVertical: 4 }}>
                  <Icon name={e.madeUp ? 'check-circle' : e.added > 0 ? 'plus-circle-outline' : 'minus-circle-outline'} size={18} color={e.madeUp ? colors.emeraldBright : e.added > 0 ? colors.gold : colors.textMuted} />
                  <T v="bodyMd" style={{ flex: 1 }}>
                    {e.madeUp ? `Made up ${e.madeUp} ${NAME[e.prayer]}${e.auto ? ' (logged late)' : ''}` : e.added > 0 ? `${e.auto ? 'Missed' : 'Added'} ${e.added} ${e.auto ? '' : 'missed '}${NAME[e.prayer]}${e.auto ? ' (time ended)' : ''}` : `Removed ${-e.added} ${NAME[e.prayer]}`}
                  </T>
                  <T v="bodySm" color={colors.textFaint}>{new Date(e.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</T>
                </Row>
              ))}
            </Card>
          </>
        ) : null}

        <Inset>
          <Quote text="Whoever forgets a prayer or sleeps through it, its expiation is to pray it when he remembers it." source="Sahih Muslim 684" />
        </Inset>
      </Screen>
    </PremiumGate>
  );
}
