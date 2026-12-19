import { effectiveHalfLifeHours, type HalfLifeProfile } from './half-life';

const base: HalfLifeProfile = {
  preset: 'typical',
  smoker: false,
  birthControlPill: false,
  pregnancyHalfLifeHours: null,
};

describe('effectiveHalfLifeHours', () => {
  it('uses the presets', () => {
    expect(effectiveHalfLifeHours({ ...base, preset: 'fast' })).toBe(3);
    expect(effectiveHalfLifeHours(base)).toBe(5);
    expect(effectiveHalfLifeHours({ ...base, preset: 'slow' })).toBe(8);
  });

  it('applies smoker and pill modifiers, stacking', () => {
    expect(effectiveHalfLifeHours({ ...base, smoker: true })).toBeCloseTo(3.25);
    expect(effectiveHalfLifeHours({ ...base, birthControlPill: true })).toBeCloseTo(7.5);
    expect(effectiveHalfLifeHours({ ...base, smoker: true, birthControlPill: true })).toBeCloseTo(4.875);
  });

  it('uses the pregnancy value instead of preset and modifiers, clamped to 1.5–15 h', () => {
    expect(effectiveHalfLifeHours({ ...base, smoker: true, pregnancyHalfLifeHours: 12 })).toBe(12);
    expect(effectiveHalfLifeHours({ ...base, pregnancyHalfLifeHours: 20 })).toBe(15);
    expect(effectiveHalfLifeHours({ ...base, pregnancyHalfLifeHours: 0.5 })).toBe(1.5);
  });
});
