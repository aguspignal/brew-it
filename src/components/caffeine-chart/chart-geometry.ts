/**
 * Pure geometry for the caffeine chart on Today: the time window, sampled points, axes,
 * markers and SVG paths. No React, so it is unit tested.
 */
import { type BodySeries, HOUR_MS, MINUTE_MS, bodyAt } from '@/domain/pharmacokinetics';
import { type SleepSettings, bedtimesBetween } from '@/domain/projection';
import { atTimeOfDay } from '@/domain/time-of-day';

/** Hours shown before and after now. The model's curve covers ±24 h; the chart shows part of it. */
export const CHART_HOURS = { past: 6, future: 18 } as const;
/** Minutes between plotted samples, aligned to the clock so the shape does not shift each minute. */
export const SAMPLE_STEP_MIN = 5;
/** Hours between time labels, on the local clock (00, 04, 08, 12, 16, 20). */
export const TIME_TICK_HOURS = 4;
/** Space around the plot for the time labels and the "now" label, in dp. The left side fits the mg labels. */
export const PLOT_INSETS = { right: 8, top: 18, bottom: 22 } as const;
/** Width of one digit of the 12 sp mg labels, rounded up, and the gap between a label and the plot. */
export const MG_LABEL = { digitDp: 7, gapDp: 6 } as const;

/** Left inset just wide enough for the widest mg label, so the labels sit close to the screen edge. */
export function mgLabelInset(maxMg: number): number {
  return String(Math.round(maxMg)).length * MG_LABEL.digitDp + MG_LABEL.gapDp;
}

export type TimeRange = { startMs: number; endMs: number };
export type Point = { ms: number; mg: number };
export type Plot = { left: number; top: number; width: number; height: number };

export function chartWindow(nowMs: number): TimeRange {
  return {
    startMs: nowMs - CHART_HOURS.past * HOUR_MS,
    endMs: nowMs + CHART_HOURS.future * HOUR_MS,
  };
}

const mgAt = (series: BodySeries, ms: number) => bodyAt(series, ms) ?? 0;

/**
 * Points from `fromMs` to `toMs` (both included), one every `stepMin` minutes on the clock,
 * plus each time in `extraMs` inside the range (so a level reset drops where it happens).
 */
export function samplePoints(
  series: BodySeries,
  fromMs: number,
  toMs: number,
  extraMs: readonly number[] = [],
  stepMin = SAMPLE_STEP_MIN,
): Point[] {
  if (toMs < fromMs) return [];
  const step = stepMin * MINUTE_MS;
  const times = new Set([fromMs, toMs]);
  for (let t = Math.ceil(fromMs / step) * step; t < toMs; t += step) times.add(t);
  for (const t of extraMs) if (t > fromMs && t < toMs) times.add(t);
  return [...times].sort((a, b) => a - b).map((ms) => ({ ms, mg: mgAt(series, ms) }));
}

/** Highest 1-min sample within [fromMs, toMs]; the earliest one if several are equal. */
export function peakIn(series: BodySeries, fromMs: number, toMs: number): Point {
  let peak: Point = { ms: fromMs, mg: mgAt(series, fromMs) };
  const first = Math.max(0, Math.ceil((fromMs - series.startMs) / series.stepMs));
  const last = Math.min(series.bodyMg.length - 1, Math.floor((toMs - series.startMs) / series.stepMs));
  for (let i = first; i <= last; i++) {
    if (series.bodyMg[i] > peak.mg) peak = { ms: series.startMs + i * series.stepMs, mg: series.bodyMg[i] };
  }
  return peak;
}

const MG_STEPS = [25, 50, 100, 200, 250, 500, 1000];
const MAX_MG_INTERVALS = 4;
const MIN_AXIS_MG = 100;

/** The mg axis: room above the peak and the threshold, at most four round steps. */
export function mgAxis(peakMg: number, thresholdMg: number): { maxMg: number; ticks: number[] } {
  const top = Math.max(peakMg * 1.1, thresholdMg * 1.25, MIN_AXIS_MG);
  const step =
    MG_STEPS.find((s) => Math.ceil(top / s) <= MAX_MG_INTERVALS) ??
    Math.ceil(top / MAX_MG_INTERVALS / 1000) * 1000;
  const intervals = Math.ceil(top / step);
  return { maxMg: intervals * step, ticks: Array.from({ length: intervals + 1 }, (_, i) => i * step) };
}

/** Local clock times every `everyHours` hours (from midnight) within the range. */
export function timeTicks(range: TimeRange, everyHours = TIME_TICK_HOURS): number[] {
  const ticks: number[] = [];
  const days = Math.ceil((range.endMs - range.startMs) / (24 * HOUR_MS));
  for (let day = 0; day <= days; day++) {
    for (let h = 0; h < 24; h += everyHours) {
      const t = atTimeOfDay(range.startMs, h * 60, day);
      if (t >= range.startMs && t <= range.endMs) ticks.push(t);
    }
  }
  return ticks;
}

export type Scales = {
  x: (ms: number) => number;
  y: (mg: number) => number;
  /** Time at a horizontal position, clamped to the range. */
  msAt: (x: number) => number;
};

export function makeScales(range: TimeRange, maxMg: number, plot: Plot): Scales {
  const span = range.endMs - range.startMs;
  return {
    x: (ms) => plot.left + ((ms - range.startMs) / span) * plot.width,
    y: (mg) => plot.top + plot.height - (Math.min(Math.max(mg, 0), maxMg) / maxMg) * plot.height,
    msAt: (x) => {
      const fraction = Math.min(Math.max((x - plot.left) / plot.width, 0), 1);
      return range.startMs + fraction * span;
    },
  };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function linePath(points: readonly Point[], s: Scales): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${round1(s.x(p.ms))},${round1(s.y(p.mg))}`).join('');
}

/** The line closed down to 0 mg, for the filled area. */
export function areaPath(points: readonly Point[], s: Scales): string {
  if (points.length === 0) return '';
  const base = round1(s.y(0));
  const firstX = round1(s.x(points[0].ms));
  const lastX = round1(s.x(points[points.length - 1].ms));
  return `${linePath(points, s)}L${lastX},${base}L${firstX},${base}Z`;
}

export type ChartInput = {
  curve: BodySeries;
  nowMs: number;
  thresholdMg: number;
  sleep: SleepSettings;
  drinkTimesMs: readonly number[];
  /** Level resets: not marked, but sampled so the curve drops to 0 where each one happens. */
  resetsMs: readonly number[];
};

export type ChartGeometry = {
  width: number;
  height: number;
  range: TimeRange;
  plot: Plot;
  scales: Scales;
  peak: Point;
  mgTicks: { mg: number; y: number }[];
  timeTicks: { ms: number; x: number }[];
  /** Logged part of the curve, up to now. */
  past: { line: string; area: string };
  /** Projection from now on, assuming no more drinks. */
  future: { line: string; area: string };
  nowX: number;
  thresholdY: number;
  bedtimes: { x1: number; x2: number }[];
  /** Drink markers, on the curve where each drink starts. */
  drinks: { x: number; y: number }[];
};

const inRange = (ms: number, r: TimeRange) => ms >= r.startMs && ms <= r.endMs;

export function chartGeometry(input: ChartInput, size: { width: number; height: number }): ChartGeometry {
  const { curve, nowMs, thresholdMg, sleep } = input;
  const range = chartWindow(nowMs);
  const peak = peakIn(curve, range.startMs, range.endMs);
  const axis = mgAxis(peak.mg, thresholdMg);
  const left = mgLabelInset(axis.maxMg);
  const plot: Plot = {
    left,
    top: PLOT_INSETS.top,
    width: Math.max(1, size.width - left - PLOT_INSETS.right),
    height: Math.max(1, size.height - PLOT_INSETS.top - PLOT_INSETS.bottom),
  };
  const scales = makeScales(range, axis.maxMg, plot);

  // Each reset drops the level within one minute: plot the minute before it and the reset itself.
  const resetTimes = input.resetsMs.flatMap((r) => [r - MINUTE_MS, r]);
  const past = samplePoints(curve, range.startMs, nowMs, resetTimes);
  const future = samplePoints(curve, nowMs, range.endMs, resetTimes);

  return {
    width: size.width,
    height: size.height,
    range,
    plot,
    scales,
    peak,
    mgTicks: axis.ticks.map((mg) => ({ mg, y: scales.y(mg) })),
    timeTicks: timeTicks(range).map((ms) => ({ ms, x: scales.x(ms) })),
    past: { line: linePath(past, scales), area: areaPath(past, scales) },
    future: { line: linePath(future, scales), area: areaPath(future, scales) },
    nowX: scales.x(nowMs),
    thresholdY: scales.y(thresholdMg),
    bedtimes: bedtimesBetween(range.startMs, range.endMs, sleep).map((b) => ({
      x1: scales.x(Math.max(b.startMs, range.startMs)),
      x2: scales.x(Math.min(b.endMs, range.endMs)),
    })),
    drinks: input.drinkTimesMs
      .filter((ms) => inRange(ms, range))
      .map((ms) => ({ x: scales.x(ms), y: scales.y(mgAt(curve, ms)) })),
  };
}

export type Reading = { ms: number; mg: number; x: number; y: number };

/** What the chart shows at horizontal position `x`, snapped to the minute. */
export function readingAt(x: number, g: ChartGeometry, curve: BodySeries): Reading {
  const first = Math.ceil(g.range.startMs / MINUTE_MS) * MINUTE_MS;
  const last = Math.floor(g.range.endMs / MINUTE_MS) * MINUTE_MS;
  const ms = Math.min(Math.max(Math.round(g.scales.msAt(x) / MINUTE_MS) * MINUTE_MS, first), last);
  const mg = mgAt(curve, ms);
  return { ms, mg, x: g.scales.x(ms), y: g.scales.y(mg) };
}
