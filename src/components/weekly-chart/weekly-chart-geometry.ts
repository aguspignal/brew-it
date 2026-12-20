/**
 * Pure geometry for the daily-totals bar chart on History: one bar per day, the positions of
 * its value and weekday labels, and the daily-limit line. No React, so it is unit tested.
 */

/** Space around the bars: value labels above, weekday labels below (dp). The bars span the full width. */
export const BAR_INSETS = { left: 0, right: 0, top: 18, bottom: 22 } as const;
/** Share of each day's slot that its bar fills. */
export const BAR_FILL = 0.6;
/** Gap between a label and the bar top or line it sits on (dp). */
export const LABEL_GAP = 4;
/** Font size of the value and limit labels, when the caller does not pass one (dp). */
const DEFAULT_LABEL_SIZE = 12;
/** Radius of a bar's top corners (dp). */
export const BAR_RADIUS = 4;
/** Room above the taller of the highest bar and the limit line. */
const HEADROOM = 1.1;

export type DayTotal = { dayMs: number; mg: number };
export type Bar = DayTotal & {
  over: boolean;
  centerX: number;
  /** Top of the bar; the baseline for a day with 0 mg. */
  topY: number;
  /** SVG path of the bar with rounded top corners; empty for 0 mg. */
  path: string;
};
/** The limit label sits just above the limit line, at the left or right end of the chart. */
export type LimitLabel = { x: number; y: number; anchor: 'start' | 'end' };
export type BarChartGeometry = {
  width: number;
  height: number;
  plot: { left: number; top: number; width: number; height: number };
  baselineY: number;
  limitY: number;
  limitLabel: LimitLabel;
  bars: Bar[];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** A bar from `bottom` up to `top`, with its top corners rounded. */
export function barPath(left: number, top: number, width: number, bottom: number, radius = BAR_RADIUS): string {
  const height = bottom - top;
  if (height <= 0 || width <= 0) return '';
  const r = Math.min(radius, width / 2, height);
  const [l, t, rgt, b] = [left, top, left + width, bottom].map(round2);
  return (
    `M${l},${b}V${round2(t + r)}Q${l},${t} ${round2(l + r)},${t}` +
    `H${round2(rgt - r)}Q${rgt},${t} ${rgt},${round2(t + r)}V${b}Z`
  );
}

export function barChartGeometry(
  days: readonly DayTotal[],
  limitMg: number,
  size: { width: number; height: number },
  labelSize = DEFAULT_LABEL_SIZE,
): BarChartGeometry {
  const plot = {
    left: BAR_INSETS.left,
    top: BAR_INSETS.top,
    width: Math.max(0, size.width - BAR_INSETS.left - BAR_INSETS.right),
    height: Math.max(0, size.height - BAR_INSETS.top - BAR_INSETS.bottom),
  };
  const baselineY = plot.top + plot.height;
  const maxMg = Math.max(limitMg, ...days.map((d) => d.mg)) * HEADROOM;
  const y = (mg: number) => (maxMg > 0 ? baselineY - (plot.height * mg) / maxMg : baselineY);

  const slot = days.length > 0 ? plot.width / days.length : 0;
  const barWidth = slot * BAR_FILL;

  const bars = days.map((d, i) => {
    const centerX = plot.left + slot * (i + 0.5);
    const topY = y(d.mg);
    return {
      ...d,
      over: d.mg > limitMg,
      centerX,
      topY,
      path: barPath(centerX - barWidth / 2, topY, barWidth, baselineY),
    };
  });

  const limitY = y(limitMg);
  const labelBottom = limitY - LABEL_GAP;
  // An end bar is in the way when it, or its value label, reaches above the limit label's bottom.
  const blocks = (b: Bar | undefined) => b != null && b.topY - LABEL_GAP - labelSize < labelBottom;
  const atLeft = blocks(bars[bars.length - 1]) && !blocks(bars[0]);
  const limitLabel: LimitLabel = atLeft
    ? { x: plot.left, y: labelBottom, anchor: 'start' }
    : { x: plot.left + plot.width, y: labelBottom, anchor: 'end' };

  return { width: size.width, height: size.height, plot, baselineY, limitY, limitLabel, bars };
}
