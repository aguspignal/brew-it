import { atTimeOfDay, groupByLocalDay, startOfLocalDay } from './time-of-day';

const day = (d: number, h: number, m = 0) => new Date(2026, 0, d, h, m).getTime();

describe('groupByLocalDay', () => {
  const times = [day(14, 23, 59), day(15, 0, 0), day(15, 8), day(13, 12)];

  it('groups by local midnight, newest day first, keeping item order', () => {
    expect(groupByLocalDay(times, (t) => t)).toEqual([
      { dayMs: day(15, 0), items: [day(15, 0, 0), day(15, 8)] },
      { dayMs: day(14, 0), items: [day(14, 23, 59)] },
      { dayMs: day(13, 0), items: [day(13, 12)] },
    ]);
  });

  it('returns nothing for no items', () => {
    expect(groupByLocalDay([], (t: number) => t)).toEqual([]);
  });
});

describe('local days', () => {
  it('finds local midnight and days before it', () => {
    expect(startOfLocalDay(day(15, 13, 30))).toBe(day(15, 0));
    expect(atTimeOfDay(day(15, 13), 0, -7)).toBe(day(8, 0));
  });
});
