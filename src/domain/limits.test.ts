import { recentDailyTotals } from './limits';
import type { Intake } from './pharmacokinetics';
import { atTimeOfDay } from './time-of-day';

const now = new Date(2026, 11, 20, 15, 30).getTime();
const at = (dayOffset: number, hour: number): Intake => ({
  startMs: atTimeOfDay(now, hour * 60, dayOffset),
  durationMin: 5,
  mg: 100,
  loggedMs: now,
});

describe('recentDailyTotals', () => {
  it('covers the given number of days ending today, oldest first, at local midnight', () => {
    const days = recentDailyTotals([], now, 7);
    expect(days).toHaveLength(7);
    expect(days[0].dayMs).toBe(new Date(2026, 11, 14).getTime());
    expect(days[6].dayMs).toBe(new Date(2026, 11, 20).getTime());
    expect(days.every((d) => d.mg === 0)).toBe(true);
  });

  it('sums drinks on the local day they started and ignores days outside the range', () => {
    const intakes = [at(0, 8), at(0, 14), at(-1, 23), at(-6, 0), at(-7, 12), { ...at(-2, 10), mg: 42 }];
    expect(recentDailyTotals(intakes, now, 7).map((d) => d.mg)).toEqual([100, 0, 0, 0, 42, 100, 200]);
  });
});
