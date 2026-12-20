import { BAR_FILL, BAR_INSETS, barChartGeometry, barPath } from './weekly-chart-geometry';

const DAY_MS = 24 * 60 * 60 * 1000;
const week = (mgs: number[]) => mgs.map((mg, i) => ({ dayMs: i * DAY_MS, mg }));
const size = { width: 348, height: 180 };

describe('barChartGeometry', () => {
  it('spaces one bar per day evenly across the plot', () => {
    const g = barChartGeometry(week([0, 100, 200, 300, 400, 500, 50]), 400, size);
    const slot = (size.width - BAR_INSETS.left - BAR_INSETS.right) / 7;
    expect(g.bars).toHaveLength(7);
    g.bars.forEach((b, i) => expect(b.centerX).toBeCloseTo(BAR_INSETS.left + slot * (i + 0.5)));
  });

  it('marks only days above the limit as over', () => {
    const g = barChartGeometry(week([399, 400, 401]), 400, size);
    expect(g.bars.map((b) => b.over)).toEqual([false, false, true]);
  });

  it('keeps the tallest bar and the limit line inside the plot, below the label inset', () => {
    const g = barChartGeometry(week([100, 650, 200]), 400, size);
    const tallest = g.bars[1];
    expect(tallest.topY).toBeGreaterThan(g.plot.top);
    expect(g.limitY).toBeGreaterThan(tallest.topY);
    expect(g.limitY).toBeLessThan(g.baselineY);
    expect(g.baselineY).toBe(size.height - BAR_INSETS.bottom);
  });

  it('scales bar heights by mg from the baseline', () => {
    const g = barChartGeometry(week([100, 200]), 400, size);
    const h = (i: number) => g.baselineY - g.bars[i].topY;
    expect(h(1)).toBeCloseTo(h(0) * 2);
    expect(g.baselineY - g.limitY).toBeCloseTo(h(0) * 4);
  });

  it('draws no bar for a day with 0 mg but keeps its label position', () => {
    const g = barChartGeometry(week([0, 100]), 400, size);
    expect(g.bars[0].path).toBe('');
    expect(g.bars[0].topY).toBe(g.baselineY);
  });

  it('grows the bars with the width', () => {
    const g = barChartGeometry(week([100]), 400, { width: 1000, height: 180 });
    const xs = g.bars[0].path.match(/[MHQ]\s?(-?[\d.]+)/g)!.map((s) => Number(s.slice(1)));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1000 * BAR_FILL);
  });

  it('spans the bars and limit line across the full width', () => {
    const g = barChartGeometry(week([100, 200]), 400, size);
    expect(g.plot.left).toBe(0);
    expect(g.plot.width).toBe(size.width);
  });

  it('puts the limit label above the line at the right end', () => {
    const g = barChartGeometry(week([100, 100, 100]), 400, size);
    expect(g.limitLabel).toEqual({ x: size.width, y: g.limitY - 4, anchor: 'end' });
  });

  it('moves the limit label to the left end when the last bar reaches it', () => {
    const g = barChartGeometry(week([100, 100, 390]), 400, size);
    expect(g.limitLabel).toEqual({ x: 0, y: g.limitY - 4, anchor: 'start' });
  });

  it('keeps the limit label on the right when both end bars reach it', () => {
    const g = barChartGeometry(week([500, 100, 500]), 400, size);
    expect(g.limitLabel.anchor).toBe('end');
  });
});

describe('barPath', () => {
  it('rounds the top corners and keeps the bottom square', () => {
    expect(barPath(10, 20, 20, 100, 4)).toBe('M10,100V24Q10,20 14,20H26Q30,20 30,24V100Z');
  });

  it('shrinks the radius for very short bars', () => {
    expect(barPath(0, 98, 20, 100, 4)).toBe('M0,100V100Q0,98 2,98H18Q20,98 20,100V100Z');
  });

  it('is empty when there is nothing to draw', () => {
    expect(barPath(0, 100, 20, 100)).toBe('');
  });
});
