import type { HalfLifeProfile } from './half-life';
import { dailyStatus, dailyTotalMg, dailyTotals, isOverSingleDose } from './limits';
import { HOUR_MS } from './pharmacokinetics';
import { SLEEP_DEFAULTS, bedtimesBetween, nextBedtime, project } from './projection';

const day = (d: number, h: number, m = 0) => new Date(2026, 0, d, h, m).getTime();

const typical: HalfLifeProfile = {
  preset: 'typical',
  smoker: false,
  birthControlPill: false,
  pregnancyHalfLifeHours: null,
};

describe('nextBedtime (default 23:00–00:00)', () => {
  it('is tonight during the day', () => {
    expect(nextBedtime(day(15, 15), SLEEP_DEFAULTS)).toEqual({
      startMs: day(15, 23),
      endMs: day(16, 0),
    });
  });

  it('is the current range while inside it', () => {
    expect(nextBedtime(day(15, 23, 30), SLEEP_DEFAULTS).startMs).toBe(day(15, 23));
  });

  it('moves to the next night once the range has ended', () => {
    expect(nextBedtime(day(16, 0, 30), SLEEP_DEFAULTS).startMs).toBe(day(16, 23));
  });

  it('handles a range that runs past midnight', () => {
    const s = { ...SLEEP_DEFAULTS, bedtimeStart: 23 * 60, bedtimeEnd: 60 };
    expect(nextBedtime(day(16, 0, 30), s).startMs).toBe(day(15, 23));
  });

  it('handles a range within one day', () => {
    const s = { ...SLEEP_DEFAULTS, bedtimeStart: 21 * 60, bedtimeEnd: 22 * 60 };
    expect(nextBedtime(day(15, 21, 30), s)).toEqual({ startMs: day(15, 21), endMs: day(15, 22) });
  });
});

describe('bedtimesBetween', () => {
  it('lists every range that overlaps the window, including one already running', () => {
    expect(bedtimesBetween(day(15, 23, 30), day(16, 23, 30), SLEEP_DEFAULTS)).toEqual([
      { startMs: day(15, 23), endMs: day(16, 0) },
      { startMs: day(16, 23), endMs: day(17, 0) },
    ]);
  });

  it('finds a range that started the day before the window', () => {
    const s = { ...SLEEP_DEFAULTS, bedtimeStart: 23 * 60, bedtimeEnd: 7 * 60 };
    expect(bedtimesBetween(day(16, 6), day(16, 12), s)).toEqual([{ startMs: day(15, 23), endMs: day(16, 7) }]);
  });

  it('is empty when no range overlaps or the range has no length', () => {
    expect(bedtimesBetween(day(15, 8), day(15, 20), SLEEP_DEFAULTS)).toEqual([]);
    const zero = { ...SLEEP_DEFAULTS, bedtimeStart: 23 * 60, bedtimeEnd: 23 * 60 };
    expect(bedtimesBetween(day(15, 8), day(16, 8), zero)).toEqual([]);
  });
});

describe('project', () => {
  const intakes = [{ startMs: day(15, 15), durationMin: 0, mg: 150 }];

  it('reports now, bedtime value and the below-threshold time', () => {
    const p = project(intakes, typical, SLEEP_DEFAULTS, day(15, 16));
    expect(p.halfLifeHours).toBe(5);
    expect(p.nowMg).toBeGreaterThan(130);
    expect(p.bedtime.startMs).toBe(day(15, 23));
    expect(p.bedtime.mg).toBeGreaterThan(48.5);
    expect(p.bedtime.mg).toBeLessThan(51.5);
    expect(p.bedtime.overThreshold).toBe(false);
    expect(p.belowThresholdAtMs).not.toBeNull();
    expect(p.belowThresholdAtMs!).toBeLessThan(day(15, 23));
  });

  it('returns a ±24 h curve', () => {
    const now = day(15, 16);
    const p = project(intakes, typical, SLEEP_DEFAULTS, now);
    expect(p.curve.startMs).toBe(now - 24 * HOUR_MS);
    expect(p.curve.bodyMg.length).toBe(48 * 60 + 1);
  });

  it('starts from 0 after a level reset', () => {
    const p = project(intakes, typical, SLEEP_DEFAULTS, day(15, 16), [day(15, 15, 30)]);
    expect(p.nowMg).toBe(0);
    expect(p.bedtime.mg).toBe(0);
    expect(p.belowThresholdAtMs).toBe(day(15, 16));
  });

  it('flags a bedtime over the threshold', () => {
    const late = [{ startMs: day(15, 20), durationMin: 10, mg: 150 }];
    const p = project(late, typical, SLEEP_DEFAULTS, day(15, 20));
    expect(p.bedtime.overThreshold).toBe(true);
    expect(p.belowThresholdAtMs!).toBeGreaterThan(day(15, 23));
  });
});

describe('limits', () => {
  const intakes = [
    { startMs: day(15, 8), durationMin: 10, mg: 126 },
    { startMs: day(15, 23, 50), durationMin: 30, mg: 96 },
    { startMs: day(16, 0, 10), durationMin: 5, mg: 63 },
  ];

  it('totals by local calendar day, counting a drink on the day it started', () => {
    expect(dailyTotalMg(intakes, day(15, 12))).toBe(222);
    expect(dailyTotalMg(intakes, day(16, 12))).toBe(63);
    expect(dailyTotals(intakes).get(day(15, 0))).toBe(222);
  });

  it('compares against adult limits', () => {
    expect(dailyStatus(450)).toMatchObject({ over: true, limitMg: 400 });
    expect(isOverSingleDose(200)).toBe(false);
    expect(isOverSingleDose(201)).toBe(true);
  });
});
