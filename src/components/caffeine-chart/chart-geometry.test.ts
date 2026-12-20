import { HOUR_MS, MINUTE_MS, type BodySeries } from '@/domain/pharmacokinetics';
import { SLEEP_DEFAULTS } from '@/domain/projection';

import {
  areaPath,
  chartGeometry,
  chartWindow,
  linePath,
  makeScales,
  mgAxis,
  mgLabelInset,
  peakIn,
  readingAt,
  samplePoints,
  timeTicks,
} from './chart-geometry';

const at = (d: number, h: number, m = 0) => new Date(2026, 0, d, h, m).getTime();

/** A series whose value at each minute is `f(minutes since start)`. */
const seriesFrom = (startMs: number, minutes: number, f: (i: number) => number): BodySeries => ({
  startMs,
  stepMs: MINUTE_MS,
  bodyMg: Float64Array.from({ length: minutes + 1 }, (_, i) => f(i)),
});

describe('chartWindow', () => {
  it('shows 6 h before now and 18 h after', () => {
    const now = at(15, 14);
    expect(chartWindow(now)).toEqual({ startMs: at(15, 8), endMs: at(16, 8) });
  });
});

describe('samplePoints', () => {
  const series = seriesFrom(at(15, 0), 24 * 60, (i) => i);

  it('includes both ends and clock-aligned steps between them', () => {
    const points = samplePoints(series, at(15, 10, 2), at(15, 10, 21));
    expect(points.map((p) => new Date(p.ms).getMinutes())).toEqual([2, 5, 10, 15, 20, 21]);
    expect(points[0].mg).toBe(10 * 60 + 2);
  });

  it('adds extra times inside the range only', () => {
    const points = samplePoints(series, at(15, 10), at(15, 10, 10), [at(15, 10, 7), at(15, 11)]);
    expect(points.map((p) => new Date(p.ms).getMinutes())).toEqual([0, 5, 7, 10]);
  });

  it('reads 0 outside the series', () => {
    expect(samplePoints(series, at(14, 23, 55), at(14, 23, 55))).toEqual([{ ms: at(14, 23, 55), mg: 0 }]);
  });
});

describe('peakIn', () => {
  it('finds the highest sample within the range only', () => {
    const series = seriesFrom(at(15, 0), 600, (i) => (i === 100 ? 500 : i === 300 ? 120 : 10));
    expect(peakIn(series, at(15, 2), at(15, 8))).toEqual({ ms: at(15, 5), mg: 120 });
  });
});

describe('mgLabelInset', () => {
  it('fits the widest mg label plus the gap to the plot', () => {
    expect(mgLabelInset(100)).toBe(3 * 7 + 6);
    expect(mgLabelInset(1200)).toBe(4 * 7 + 6);
  });
});

describe('mgAxis', () => {
  it('leaves room above the peak in round steps', () => {
    expect(mgAxis(150, 60)).toEqual({ maxMg: 200, ticks: [0, 50, 100, 150, 200] });
    expect(mgAxis(400, 60)).toEqual({ maxMg: 600, ticks: [0, 200, 400, 600] });
  });

  it('keeps a 100 mg minimum and always shows the threshold', () => {
    expect(mgAxis(0, 60).maxMg).toBe(100);
    expect(mgAxis(10, 150).maxMg).toBeGreaterThanOrEqual(150 * 1.25);
  });
});

describe('timeTicks', () => {
  it('marks every 4 hours from midnight on the local clock', () => {
    const ticks = timeTicks({ startMs: at(15, 9), endMs: at(16, 9) });
    expect(ticks).toEqual([at(15, 12), at(15, 16), at(15, 20), at(16, 0), at(16, 4), at(16, 8)]);
  });

  it('includes ticks on the range edges', () => {
    const ticks = timeTicks({ startMs: at(15, 8), endMs: at(16, 8) });
    expect(ticks[0]).toBe(at(15, 8));
    expect(ticks.at(-1)).toBe(at(16, 8));
  });
});

describe('scales and paths', () => {
  const range = { startMs: at(15, 0), endMs: at(15, 10) };
  const s = makeScales(range, 100, { left: 10, top: 0, width: 100, height: 50 });

  it('maps time and mg to the plot and back', () => {
    expect(s.x(at(15, 5))).toBe(60);
    expect(s.y(0)).toBe(50);
    expect(s.y(100)).toBe(0);
    expect(s.y(500)).toBe(0); // clamped to the axis
    expect(s.msAt(60)).toBe(at(15, 5));
    expect(s.msAt(-100)).toBe(range.startMs);
  });

  it('closes the area down to 0 mg', () => {
    const points = [
      { ms: at(15, 0), mg: 0 },
      { ms: at(15, 10), mg: 50 },
    ];
    expect(linePath(points, s)).toBe('M10,50L110,25');
    expect(areaPath(points, s)).toBe('M10,50L110,25L110,50L10,50Z');
    expect(areaPath([], s)).toBe('');
  });
});

describe('chartGeometry', () => {
  const now = at(15, 14);
  const curve = seriesFrom(now - 24 * HOUR_MS, 48 * 60, () => 80);
  const g = chartGeometry(
    {
      curve,
      nowMs: now,
      thresholdMg: 60,
      sleep: SLEEP_DEFAULTS,
      drinkTimesMs: [at(15, 1), at(15, 9)],
      resetsMs: [at(15, 12)],
    },
    { width: 300, height: 200 },
  );

  it('splits the curve at now', () => {
    const nowX = Math.round(g.nowX * 10) / 10;
    expect(g.past.line.endsWith(`L${nowX},${Math.round(g.scales.y(80) * 10) / 10}`)).toBe(true);
    expect(g.future.line.startsWith(`M${nowX},`)).toBe(true);
  });

  it('places the threshold, bedtime and drink markers in the window', () => {
    expect(g.thresholdY).toBeCloseTo(g.scales.y(60));
    expect(g.bedtimes).toEqual([{ x1: g.scales.x(at(15, 23)), x2: g.scales.x(at(16, 0)) }]);
    // On the curve (80 mg here), not on the time axis.
    expect(g.drinks).toEqual([{ x: g.scales.x(at(15, 9)), y: g.scales.y(80) }]);
  });

  it('reads the curve at a touch, snapped to the minute and kept in the window', () => {
    const r = readingAt(g.nowX + 0.01, g, curve);
    expect(r.ms % MINUTE_MS).toBe(0);
    expect(r.mg).toBe(80);
    expect(readingAt(-50, g, curve).ms).toBe(g.range.startMs);
    expect(readingAt(1000, g, curve).ms).toBe(g.range.endMs);
  });
});
