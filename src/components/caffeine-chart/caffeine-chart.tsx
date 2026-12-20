import { memo, useMemo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { GestureDetector, type PanGestureEvent, usePanGesture } from 'react-native-gesture-handler';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColors, Type } from '@/constants/theme';
import type { BodySeries } from '@/domain/pharmacokinetics';
import type { SleepSettings } from '@/domain/projection';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

import { type ChartGeometry, MG_LABEL, type Reading, chartGeometry, readingAt } from './chart-geometry';

const HEIGHT = 280;
const LABEL_SIZE = Type.caption.fontSize;
/** Hour labels under the plot: a little smaller than the other labels so six or seven fit. */
const TIME_LABEL_SIZE = LABEL_SIZE - 2;
const MARKER_RADIUS = 4;
/** Time labels closer than this to a plot edge are anchored to that edge so they are not cut off. */
const EDGE_LABEL_DP = 20;
/**
 * Direction lock for reading the chart. A drag takes over once it moves this far sideways, which is
 * before the screen's scroll view reacts to vertical movement (Android touch slop, about 8 dp), so
 * a mostly horizontal drag keeps reading through any later drift.
 */
const DRAG_ACTIVATE_X_DP = 6;
/** A touch that moves this far vertically before the drag takes over is a scroll, not a reading. */
const DRAG_FAIL_Y_DP = 10;

type Props = {
  curve: BodySeries;
  nowMs: number;
  thresholdMg: number;
  sleep: SleepSettings;
  drinkTimesMs: readonly number[];
  resetsMs: readonly number[];
  /** Called with the time and mg under the finger while reading the chart, and null when it lifts. */
  onReadingChange?: (reading: ChartReading | null) => void;
};

export type ChartReading = { ms: number; mg: number };

/**
 * Caffeine in the body from 6 h ago to 18 h ahead: the logged curve, the projection (dashed),
 * the sleep threshold, bedtime and drinks. Drag along it to read the time and mg; the chart draws
 * the cursor and reports the reading through `onReadingChange` for the screen to show.
 */
export function CaffeineChart({
  curve,
  nowMs,
  thresholdMg,
  sleep,
  drinkTimesMs,
  resetsMs,
  onReadingChange,
}: Props) {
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

  // The reading goes to the parent from the gesture event itself, in the same batch as touchX. Doing
  // it from an effect would schedule a parent update during every commit while dragging, which React
  // counts as nested updates and stops after about 50 moves ("Maximum update depth exceeded").
  const showReadingAt = (x: number | null) => {
    setTouchX(x);
    if (!onReadingChange) return;
    const r = geometry && x != null ? readingAt(x, geometry, curve) : null;
    onReadingChange(r ? { ms: r.ms, mg: r.mg } : null);
  };
  const onTouch = (e: PanGestureEvent) => showReadingAt(e.x);

  // Callbacks run on the JS thread (runOnJS) because they set React state. onBegin shows the
  // reading as soon as the finger is down, so a tap or a hold reads too; onFinalize clears it when
  // the finger lifts or the scroll view takes the touch.
  const drag = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-DRAG_ACTIVATE_X_DP, DRAG_ACTIVATE_X_DP],
    failOffsetY: [-DRAG_FAIL_Y_DP, DRAG_FAIL_Y_DP],
    onBegin: onTouch,
    onActivate: onTouch,
    onUpdate: onTouch,
    onFinalize: () => showReadingAt(null),
  });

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
    <View style={styles.root}>
      {/* Direction-locked drag: a mostly horizontal drag owns the touch until the finger lifts, even
          if it drifts vertically; a mostly vertical swipe scrolls the screen and clears the reading.
          The layers ignore touches so x is always relative to this view. */}
      <GestureDetector gesture={drag}>
        <View
          style={styles.chart}
          onLayout={onLayout}
          accessible
          accessibilityRole="image"
          accessibilityLabel={a11yLabel}>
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
      </GestureDetector>

      <Legend colors={colors} />
    </View>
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
            x={plot.left - MG_LABEL.gapDp}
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
            fontSize={TIME_LABEL_SIZE}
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

      {g.drinks.map((d, i) => (
        <Circle
          key={`d${i}`}
          cx={d.x}
          cy={d.y}
          r={MARKER_RADIUS}
          fill={colors.accent}
          stroke={colors.background}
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
      <Circle cx={reading.x} cy={reading.y} r={5} fill={colors.primary} stroke={colors.background} strokeWidth={2} />
    </Svg>
  );
}

const SWATCH = { width: 16, height: 10 } as const;

function Legend({ colors }: { colors: ThemeColors }) {
  const { t } = useI18n();
  const midY = SWATCH.height / 2;
  const items = [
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
    {
      key: 'drink',
      label: t('chart.legendDrink'),
      swatch: (
        <Circle
          cx={SWATCH.width / 2}
          cy={midY}
          r={MARKER_RADIUS}
          fill={colors.accent}
          stroke={colors.background}
          strokeWidth={1.5}
        />
      ),
    },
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
  root: { gap: Spacing.two },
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
