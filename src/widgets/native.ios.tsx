// The iPhone widgets. HomeWidget runs inside the widget extension, not the app,
// so everything it needs must be inside it: no hooks, no values from this file.
import { Gauge, HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, gaugeStyle, lineLimit, lineSpacing, minimumScaleFactor, monospacedDigit, multilineTextAlignment, padding, tint, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { requireOptionalNativeModule } from 'expo';
import { createWidget, type Widget, type WidgetEnvironment } from 'expo-widgets';
import { WIDGET_NAMES } from './names';
import type { WidgetEntry, WidgetPlan } from './types';

const HomeWidget = (p: WidgetEntry, env: WidgetEnvironment) => {
  'widget';
  const gold = '#F5C869';
  const green = '#4EDEA3';
  const soft = '#A9B0D6';
  const white = '#F2F3FF';
  const family = env.widgetFamily;
  const lock = family === 'accessoryRectangular' || family === 'accessoryCircular';
  const wide = family === 'systemMedium' || family === 'systemLarge';
  const range = p.until ? { lower: new Date(p.from ?? p.at), upper: new Date(p.until) } : undefined;
  const root = [containerBackground({ type: 'linearGradient', colors: ['#16294D', '#070B16'], startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } }, 'widget'), widgetURL(p.url)];

  if (family === 'accessoryCircular') {
    return (
      <Gauge value={p.progress ?? 0} currentValueLabel={<Text>{p.short ?? ''}</Text>} modifiers={[gaugeStyle('circularCapacity'), ...root]}>
        <Text>{p.label}</Text>
      </Gauge>
    );
  }

  const main = (
    <VStack alignment="leading" spacing={lock ? 1 : 4}>
      <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(lock ? white : gold), lineLimit(1)]}>{p.label}</Text>
      {p.title ? <Text modifiers={[font({ size: lock ? 13 : 17, weight: 'semibold', design: 'serif' }), foregroundStyle(white), lineLimit(1), minimumScaleFactor(0.7)]}>{p.title}</Text> : null}
      {lock ? null : <Spacer minLength={0} />}
      {range ? (
        <Text timerInterval={range} countsDown modifiers={[font({ size: lock ? 20 : 28, weight: 'bold', design: 'rounded' }), monospacedDigit(), foregroundStyle(white), multilineTextAlignment('leading'), lineLimit(1), minimumScaleFactor(0.6)]} />
      ) : p.big ? (
        <Text modifiers={[font({ size: lock ? 20 : 30, weight: 'bold', design: 'rounded' }), foregroundStyle(white), lineLimit(1), minimumScaleFactor(0.5)]}>{p.big}</Text>
      ) : null}
      {p.progress !== undefined ? <ProgressView value={p.progress} modifiers={[tint(gold)]} /> : null}
      {p.line ? <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(lock ? white : soft), lineLimit(wide ? 1 : 2), minimumScaleFactor(0.8)]}>{p.line}</Text> : null}
    </VStack>
  );
  if (lock) return <VStack alignment="leading" modifiers={[frame({ maxWidth: 10000, alignment: 'leading' }), ...root]}>{main}</VStack>;

  // An ayah: Arabic, then its meaning.
  if (p.arabic) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={root}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(gold), lineLimit(1)]}>{p.label}</Text>
        <Text modifiers={[font({ size: family === 'systemLarge' ? 26 : 18 }), foregroundStyle(white), multilineTextAlignment('trailing'), lineSpacing(family === 'systemLarge' ? 18 : 9), minimumScaleFactor(0.5), padding({ top: family === 'systemLarge' ? 12 : 5 }), frame({ maxWidth: 10000, alignment: 'trailing' })]}>{p.arabic}</Text>
        <Text modifiers={[font({ size: 12, design: 'serif' }), foregroundStyle(soft), minimumScaleFactor(0.75)]}>{p.body ?? ''}</Text>
      </VStack>
    );
  }

  if (wide && p.items) {
    return (
      <VStack alignment="leading" spacing={10} modifiers={root}>
        {main}
        <HStack spacing={0}>
          {p.items.map((x) => (
            <VStack key={x.name} spacing={3} modifiers={[frame({ maxWidth: 10000 })]}>
              <Image systemName={x.done ? 'checkmark.circle.fill' : x.now ? 'circle.inset.filled' : 'circle'} size={14} color={x.done ? green : x.now ? gold : soft} />
              <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(x.now ? gold : white), lineLimit(1), minimumScaleFactor(0.7)]}>{x.name}</Text>
              <Text modifiers={[font({ size: 10 }), monospacedDigit(), foregroundStyle(soft), lineLimit(1), minimumScaleFactor(0.7)]}>{x.time}</Text>
            </VStack>
          ))}
        </HStack>
      </VStack>
    );
  }
  if (wide && p.dots) {
    const dots = p.dots;
    return (
      <HStack spacing={14} modifiers={root}>
        {main}
        <VStack spacing={7}>
          {[0, 1, 2, 3, 4].map((row) => (
            <HStack key={String(row)} spacing={7}>
              {dots.slice(row * 6, row * 6 + 6).split('').map((c, i) => (
                <Image key={String(i)} systemName={c === 'k' ? 'checkmark.circle.fill' : c === 'm' ? 'arrow.uturn.left.circle' : c === 't' ? 'circle.inset.filled' : c === 'o' ? 'star.circle' : 'circle'} size={15} color={c === 'k' ? green : c === 't' || c === 'o' ? gold : soft} />
              ))}
            </HStack>
          ))}
        </VStack>
      </HStack>
    );
  }
  return <HStack modifiers={[frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'leading' }), ...root]}>{main}</HStack>;
};

// Before the app has been opened.
const START: WidgetEntry = { at: 0, label: 'Tariq', title: 'Open Tariq', line: 'once to start this widget', url: 'tariq://' };

// Expo Go and older builds don't have the widget extension.
const widgets: Record<string, Widget<WidgetEntry>> | null = requireOptionalNativeModule('ExpoWidgets') ? Object.fromEntries(WIDGET_NAMES.map((name) => [name, createWidget(name, HomeWidget, START)])) : null;

export function showWidgets(plan: WidgetPlan) {
  if (!widgets) return;
  for (const [name, entries] of Object.entries(plan)) {
    // Through JSON: the shared storage refuses undefined and null.
    if (entries.length) widgets[name]?.updateTimeline(entries.map((e) => ({ date: new Date(e.at), props: JSON.parse(JSON.stringify(e)) as WidgetEntry })));
  }
}
