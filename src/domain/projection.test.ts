import { dailyStatus, dailyTotalMg, dailyTotals, isOverSingleDose } from './limits';
import { HOUR_MS } from './pharmacokinetics';
import {
  SLEEP_DEFAULTS,
  bedtimesBetween,
  isValidBedtime,
  nextBedtime,
  project,
  validBedtime,
  withBedtimeEdge,
} from './projection';

const day = (d: number, h: number, m = 0) => new Date(2026, 0, d, h, m).getTime();

const typical = 5;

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

describe('bedtime range limits', () => {
  const at = (h: number, m = 0) => h * 60 + m;
  const range = (start: number, end: number) => ({ ...SLEEP_DEFAULTS, bedtimeStart: start, bedtimeEnd: end });

  it('accepts 15 min to 4 h, across midnight too', () => {
    expect(isValidBedtime(range(at(23), at(0)))).toBe(true);
    expect(isValidBedtime(range(at(23), at(23, 15)))).toBe(true);
    expect(isValidBedtime(range(at(23), at(3)))).toBe(true);
    expect(isValidBedtime(range(at(23), at(23, 10)))).toBe(false);
    expect(isValidBedtime(range(at(23), at(3, 1)))).toBe(false);
    expect(isValidBedtime(range(at(23), at(23)))).toBe(false);
  });

  it('keeps a valid pick as it is', () => {
    expect(withBedtimeEdge(range(at(23), at(0)), 'bedtimeEnd', at(1, 30))).toEqual(range(at(23), at(1, 30)));
    expect(withBedtimeEdge(range(at(23), at(0)), 'bedtimeStart', at(22))).toEqual(range(at(22), at(0)));
  });

  it('moves the start when the end is picked before it', () => {
    expect(withBedtimeEdge(range(at(23), at(0)), 'bedtimeEnd', at(22))).toEqual(range(at(21), at(22)));
  });

  it('moves the end when the start is picked after it', () => {
    expect(withBedtimeEdge(range(at(23), at(0, 30)), 'bedtimeStart', at(1))).toEqual(range(at(1), at(2, 30)));
  });

  it('uses 1 h when the old length does not fit', () => {
    expect(withBedtimeEdge(range(at(22), at(7)), 'bedtimeEnd', at(21))).toEqual(range(at(20), at(21)));
  });

  it('repairs an invalid range to 1 h from its start', () => {
    expect(validBedtime(range(at(23), at(22)))).toEqual(range(at(23), at(0)));
    expect(validBedtime(range(at(23), at(1)))).toEqual(range(at(23), at(1)));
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
