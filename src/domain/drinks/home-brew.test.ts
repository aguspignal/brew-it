import {
  estimateHomeBrew,
  maxMgPerGram,
  speciesFactor,
  tablespoonsToGrams,
} from './home-brew';

describe('estimateHomeBrew', () => {
  it('V60, 18 g arabica ≈ 170 mg (Hoffmann check)', () => {
    const e = estimateHomeBrew({ method: 'pourOver', grams: 18 });
    expect(e.mg).toBeCloseTo(171);
  });

  it('shows a ±25% band', () => {
    const e = estimateHomeBrew({ method: 'drip', grams: 20 });
    expect(e.mg).toBeCloseTo(200);
    expect(e.lowMg).toBeCloseTo(150);
    expect(e.highMg).toBeCloseTo(250);
  });

  it('applies species, decaf and fraction drunk', () => {
    expect(estimateHomeBrew({ method: 'espresso', grams: 18, robustaShare: 1 }).mg).toBeCloseTo(18 * 8 * 1.6);
    expect(estimateHomeBrew({ method: 'espresso', grams: 18, decaf: true }).mg).toBeCloseTo(18 * 8 * 0.03);
    expect(estimateHomeBrew({ method: 'moka', grams: 20, fractionDrunk: 0.5 }).mg).toBeCloseTo(100);
  });

  it('blends: 1 + 0.6 × robusta share', () => {
    expect(speciesFactor(0)).toBe(1);
    expect(speciesFactor(0.5)).toBeCloseTo(1.3);
    expect(speciesFactor(1)).toBeCloseTo(1.6);
    expect(speciesFactor(2)).toBeCloseTo(1.6); // clamped
  });

  it('never exceeds the per-gram sanity cap', () => {
    expect(maxMgPerGram(0)).toBe(13);
    expect(maxMgPerGram(1)).toBe(26);
    for (const robustaShare of [0, 0.5, 1]) {
      const e = estimateHomeBrew({ method: 'lungo', grams: 10, robustaShare });
      expect(e.highMg / 10).toBeLessThanOrEqual(maxMgPerGram(robustaShare));
    }
  });

  it('treats negative grams as zero', () => {
    expect(estimateHomeBrew({ method: 'aeropress', grams: -5 }).mg).toBe(0);
  });

  it('converts level tablespoons to grams', () => {
    expect(tablespoonsToGrams(3)).toBe(15);
  });
});
