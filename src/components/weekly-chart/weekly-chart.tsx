import { useMemo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';

import { Type } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

import { type DayTotal, LABEL_GAP, barChartGeometry } from './weekly-chart-geometry';

const HEIGHT = 180;
const LABEL_SIZE = Type.caption.fontSize;

type Props = {
  /** One entry per day, oldest first. */
  days: readonly DayTotal[];
  limitMg: number;
  /** Local midnight of today; its weekday label is emphasized. */
  todayMs: number;
};

/**
 * Caffeine per day as bars across the full width, each with its total above and its weekday
 * below, and a dashed line at the daily limit, labeled just above it. Days over the limit are drawn in the danger color.
 */
export function WeeklyChart({ days, limitMg, todayMs }: Props) {
  const colors = useTheme();
  const { t, formatDate, formatWeekday } = useI18n();
  const [width, setWidth] = useState(0);

  const g = useMemo(
    () => (width > 0 ? barChartGeometry(days, limitMg, { width, height: HEIGHT }, LABEL_SIZE) : null),
    [days, limitMg, width],
  );

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  const a11yLabel = t('history.chartA11y', {
    days: days.length,
    list: days
      .map((d) => t('history.chartA11yDay', { day: formatDate(d.dayMs), mg: Math.round(d.mg) }))
      .join(', '),
    limit: limitMg,
  });

  return (
    <View style={styles.root} onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={a11yLabel}>
      {g ? (
        <Svg width={g.width} height={g.height}>
          <Line
            x1={g.plot.left}
            x2={g.plot.left + g.plot.width}
            y1={g.baselineY}
            y2={g.baselineY}
            stroke={colors.outline}
            strokeWidth={1}
          />

          {g.bars.map((b) =>
            b.path ? <Path key={b.dayMs} d={b.path} fill={b.over ? colors.danger : colors.primary} /> : null,
          )}

          <Line
            x1={g.plot.left}
            x2={g.plot.left + g.plot.width}
            y1={g.limitY}
            y2={g.limitY}
            stroke={colors.danger}
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <SvgText
            x={g.limitLabel.x}
            y={g.limitLabel.y}
            fontSize={LABEL_SIZE}
            fill={colors.danger}
            textAnchor={g.limitLabel.anchor}>
            {t('units.mg', { value: limitMg })}
          </SvgText>

          {g.bars.map((b) => {
            const today = b.dayMs === todayMs;
            return [
              <SvgText
                key={`v${b.dayMs}`}
                x={b.centerX}
                y={b.topY - LABEL_GAP}
                fontSize={LABEL_SIZE}
                fill={b.over ? colors.danger : colors.text}
                textAnchor="middle">
                {Math.round(b.mg)}
              </SvgText>,
              <SvgText
                key={`d${b.dayMs}`}
                x={b.centerX}
                y={g.height - LABEL_GAP}
                fontSize={LABEL_SIZE}
                fontWeight={today ? '600' : '400'}
                fill={today ? colors.text : colors.textSecondary}
                textAnchor="middle">
                {formatWeekday(b.dayMs)}
              </SvgText>,
            ];
          })}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { height: HEIGHT },
});
