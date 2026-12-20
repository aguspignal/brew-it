import { HALF_LIFE_DEFAULT_HOURS, clampHalfLifeHours } from './half-life';

describe('clampHalfLifeHours', () => {
  it('defaults to 5 h', () => {
    expect(HALF_LIFE_DEFAULT_HOURS).toBe(5);
  });

  it('keeps values inside 1.5–9.5 h', () => {
    expect(clampHalfLifeHours(3)).toBe(3);
    expect(clampHalfLifeHours(7.5)).toBe(7.5);
    expect(clampHalfLifeHours(0.5)).toBe(1.5);
    expect(clampHalfLifeHours(20)).toBe(9.5);
  });

  it('falls back to the default for a value that is not a number', () => {
    expect(clampHalfLifeHours(Number.NaN)).toBe(5);
    expect(clampHalfLifeHours(Number.POSITIVE_INFINITY)).toBe(5);
  });
});
