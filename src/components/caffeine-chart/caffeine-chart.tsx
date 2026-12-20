import { memo, useMemo, useState } from 'react';
import { type GestureResponderEvent, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, type ThemeColors, Type } from '@/constants/theme';
import type { BodySeries } from '@/domain/pharmacokinetics';
import type { SleepSettings } from '@/domain/projection';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

import { type ChartGeometry, type Reading, chartGeometry, readingAt } from './chart-geometry';

const HEIGHT = 200;
const LABEL_SIZE = Type.caption.fontSize;
const MARKER_RADIUS = 4;
/** Time labels closer than this to a plot edge are anchored to that edge so they are not cut off. */
const EDGE_LABEL_DP = 20;

type Props = {
  curve: BodySeries;
  nowMs: number;
  thresholdMg: number;
  sleep: SleepSettings;
  drinkTimesMs: readonly number[];
  resetsMs: readonly number[];
};

/**
 * Caffeine in the body from 6 h ago to 18 h ahead: the logged curve, the projection,
 * the sleep threshold, bedtime and drinks. Drag along it to read the time and mg.
 */
export function CaffeineChart({ curve, nowMs, thresholdMg, sleep, drinkTimesMs, resetsMs }: Props) {
  const colors = useTheme();
  const { t, formatTime } = useI18n();
  const [width, setWidth] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);

  const geometry = useMemo(
    () =>
      width > 0
        ? chartGeometry({ curve, nowMs, thresholdMg, sleep, drinkTimesMs, resetsMs }, { width, height: HEIGHT })
        : null,
    [curve, nowMs, thresholdMg, sleep, drinkTimesMs, resetsMs, width],
  );
  const reading = geometry && touchX != null ? readingAt(touchX, geometry, curve) : null;

  const timeLabels = useMemo(
    () => geometry?.timeTicks.map((tick) => formatTime(tick.ms)) ?? [],
    [geometry, formatTime],
  );

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  const onTouch = (e: GestureResponderEvent) => setTouchX(e.nativeEvent.locationX);
  const onRelease = () => setTouchX(null);

  const a11yLabel = geometry
    ? t('chart.a11y', {
        from: formatTime(geometry.range.startMs),
        to: formatTime(geometry.range.endMs),
        peak: Math.round(geometry.peak.mg),
        peakTime: formatTime(geometry.peak.ms),
        threshold: thresholdMg,
      })
    : t('chart.title');

  return (
    <ThemedView background="surface" style={styles.card}>
      <View style={styles.header}>
        <ThemedText type="label" color="textSecondary">
          {t('chart.title')}
        </ThemedText>
        <ThemedText type="label" color={reading ? 'text' : 'textSecondary'}>
          {reading
            ? t('chart.reading', { time: formatTime(reading.ms), mg: Math.round(reading.mg) })
            : t('chart.dragHint')}
        </ThemedText>
      </View>

      {/* Children ignore touches so locationX is always relative to this view. A vertical swipe
          still scrolls the screen: the scroll view takes over and the reading is cleared. */}
      <View
        style={styles.chart}
        onLayout={onLayout}
        accessible
        accessibilityRole="image"
        accessibilityLabel={a11yLabel}
        onStartShouldSetResponder={() => true}
        onResponderGrant={onTouch}
        onResponderMove={onTouch}
        onResponderRelease={onRelease}
        onResponderTerminate={onRelease}>
        {geometry ? (
          <View style={styles.layer}>
            <ChartLayers
              g={geometry}
              colors={colors}
              timeLabels={timeLabels}
              nowLabel={t('chart.now')}
              thresholdLabel={t('units.mg', { value: thresholdMg })}
            />
          </View>
        ) : null}
        {geometry && reading ? (
          <View style={styles.layer}>
            <Cursor g={geometry} reading={reading} colors={colors} />
          </View>
        ) : null}
      </View>

      <Legend colors={colors} showResets={(geometry?.resetXs.length ?? 0) > 0} />
    </ThemedView>
  );
}

type LayersProps = {
  g: ChartGeometry;
  colors: ThemeColors;
  timeLabels: string[];
  nowLabel: string;
  thresholdLabel: string;
};

/** Everything except the touch cursor; memoized so dragging redraws only the cursor. */
const ChartLayers = memo(function ChartLayers({ g, colors, timeLabels, nowLabel, thresholdLabel }: LayersProps) {
  const { plot } = g;
  const right = plot.left + plot.width;
  const bottom = plot.top + plot.height;

  return (
    <Svg width={g.width} height={g.height}>
      {g.bedtimes.map((b) => (
        <Rect
          key={b.x1}
          x={b.x1}
          y={plot.top}
          width={b.x2 - b.x1}
          height={plot.height}
          fill={colors.surfaceHigh}
        />
      ))}

      {g.mgTicks.map((tick) => (
        <G key={tick.mg}>
          <Line x1={plot.left} x2={right} y1={tick.y} y2={tick.y} stroke={colors.outline} strokeWidth={1} />
          <SvgText
            x={plot.left - Spacing.one - Spacing.half}
            y={tick.y + LABEL_SIZE / 3}
            fontSize={LABEL_SIZE}
            fill={colors.textSecondary}
            textAnchor="end">
            {tick.mg}
          </SvgText>
        </G>
      ))}

      {g.timeTicks.map((tick, i) => (
        <G key={tick.ms}>
          <Line x1={tick.x} x2={tick.x} y1={bottom} y2={bottom + Spacing.one} stroke={colors.outline} strokeWidth={1} />
          <SvgText
            x={tick.x}
            y={g.height - Spacing.one}
            fontSize={LABEL_SIZE}
            fill={colors.textSecondary}
            textAnchor={
              tick.x - plot.left < EDGE_LABEL_DP ? 'start' : right - tick.x < EDGE_LABEL_DP ? 'end' : 'middle'
            }>
            {timeLabels[i]}
          </SvgText>
        </G>
      ))}

      <Path d={g.past.area} fill={colors.primary} fillOpacity={0.28} />
      <Path d={g.future.area} fill={colors.primary} fillOpacity={0.12} />
      <Path
        d={g.past.line}
        fill="none"
        stroke={colors.primary}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path
        d={g.future.line}
        fill="none"
        stroke={colors.primary}
        strokeWidth={2}
        strokeDasharray="5 4"
        strokeLinejoin="round"
      />

      <Line
        x1={plot.left}
        x2={right}
        y1={g.thresholdY}
        y2={g.thresholdY}
        stroke={colors.warning}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
      <SvgText
        x={right - Spacing.half}
        y={g.thresholdY - Spacing.one}
        fontSize={LABEL_SIZE}
        fill={colors.warning}
        textAnchor="end">
        {thresholdLabel}
      </SvgText>

      <Line x1={g.nowX} x2={g.nowX} y1={plot.top} y2={bottom} stroke={colors.textSecondary} strokeWidth={1} />
      <SvgText
        x={g.nowX}
        y={plot.top - Spacing.one}
        fontSize={LABEL_SIZE}
        fill={colors.textSecondary}
        textAnchor="middle">
        {nowLabel}
      </SvgText>

      {g.drinkXs.map((x, i) => (
        <Circle
          key={`d${i}`}
          cx={x}
          cy={bottom}
          r={MARKER_RADIUS}
          fill={colors.accent}
          stroke={colors.surface}
          strokeWidth={1.5}
        />
      ))}
      {g.resetXs.map((x, i) => (
        <Circle
          key={`r${i}`}
          cx={x}
          cy={bottom}
          r={MARKER_RADIUS}
          fill={colors.surface}
          stroke={colors.textSecondary}
          strokeWidth={1.5}
        />
      ))}
    </Svg>
  );
});

function Cursor({ g, reading, colors }: { g: ChartGeometry; reading: Reading; colors: ThemeColors }) {
  return (
    <Svg width={g.width} height={g.height}>
      <Line
        x1={reading.x}
        x2={reading.x}
        y1={g.plot.top}
        y2={g.plot.top + g.plot.height}
        stroke={colors.text}
        strokeWidth={1}
      />
      <Circle cx={reading.x} cy={reading.y} r={5} fill={colors.primary} stroke={colors.surface} strokeWidth={2} />
    </Svg>
  );
}

const SWATCH = { width: 16, height: 10 } as const;

function Legend({ colors, showResets }: { colors: ThemeColors; showResets: boolean }) {
  const { t } = useI18n();
  const midY = SWATCH.height / 2;
  const dot = (fill: string, stroke: string) => (
    <Circle cx={SWATCH.width / 2} cy={midY} r={MARKER_RADIUS} fill={fill} stroke={stroke} strokeWidth={1.5} />
  );
  const items = [
    {
      key: 'projected',
      label: t('chart.legendProjected'),
      swatch: (
        <Line x1={0} x2={SWATCH.width} y1={midY} y2={midY} stroke={colors.primary} strokeWidth={2} strokeDasharray="5 4" />
      ),
    },
    {
      key: 'threshold',
      label: t('chart.legendThreshold'),
      swatch: (
        <Line x1={0} x2={SWATCH.width} y1={midY} y2={midY} stroke={colors.warning} strokeWidth={1.5} strokeDasharray="3 3" />
      ),
    },
    {
      key: 'bedtime',
      label: t('chart.legendBedtime'),
      swatch: <Rect x={0} y={0} width={SWATCH.width} height={SWATCH.height} fill={colors.surfaceHigh} />,
    },
    { key: 'drink', label: t('chart.legendDrink'), swatch: dot(colors.accent, colors.surface) },
    ...(showResets
      ? [{ key: 'reset', label: t('chart.legendReset'), swatch: dot(colors.surface, colors.textSecondary) }]
      : []),
  ];

  return (
    <View style={styles.legend} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {items.map((item) => (
        <View key={item.key} style={styles.legendItem}>
          <Svg width={SWATCH.width} height={SWATCH.height}>
            {item.swatch}
          </Svg>
          <ThemedText type="caption" color="textSecondary">
            {item.label}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Radius.medium,
    gap: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  chart: { height: HEIGHT },
  layer: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
    rowGap: Spacing.one,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
  },
});
