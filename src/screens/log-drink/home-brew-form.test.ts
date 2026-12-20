import { DEFAULT_BREW_DOSE, brewRatio } from '@/domain/drinks/home-brew';

import {
  asksDrunk,
  estimateForm,
  fractionDrunkOf,
  initialHomeBrewForm,
  isFormValid,
  toDrinkRecord,
  withDate,
  withDrunkMl,
  withMethod,
  withTime,
  withWaterMl,
} from './home-brew-form';

const NOW = new Date(2026, 11, 20, 9, 30).getTime();

describe('home-brew form', () => {
  it('starts with arabica, no decaf, now, 5 min and the method dose', () => {
    const f = initialHomeBrewForm(NOW);
    expect(f).toMatchObject({
      method: 'pourOver',
      species: 'arabica',
      decaf: false,
      grams: 12,
      waterMl: 200,
      drunkMl: null,
      startedAt: NOW,
      durationMin: 5,
    });
  });

  it('defaults to 12 g / 200 ml for every method except the espresso family', () => {
    for (const m of ['pourOver', 'drip', 'aeropress', 'frenchPress', 'coldBrew', 'moka'] as const) {
      expect(DEFAULT_BREW_DOSE[m]).toEqual({ grams: 12, waterMl: 200 });
    }
    expect(DEFAULT_BREW_DOSE.espresso).toEqual({ grams: 18, waterMl: 36 });
  });

  it('switching into espresso prefills its dose and keeps the rest', () => {
    const f = withMethod({ ...initialHomeBrewForm(NOW), species: 'robusta', durationMin: 20 }, 'espresso');
    expect(f).toMatchObject({ method: 'espresso', grams: 18, waterMl: 36, species: 'robusta', durationMin: 20 });
    expect(withMethod(f, 'moka')).toMatchObject({ method: 'moka', grams: 12, waterMl: 200 });
  });

  it('switching between methods with the same default keeps edited grams and water', () => {
    const edited = { ...initialHomeBrewForm(NOW), grams: 20, waterMl: 330 };
    expect(withMethod(edited, 'frenchPress')).toMatchObject({ method: 'frenchPress', grams: 20, waterMl: 330 });
  });

  it('espresso: water does not change mg', () => {
    const base = initialHomeBrewForm(NOW, 'espresso');
    expect(estimateForm(base).mg).toBeCloseTo(18 * 8);
    expect(estimateForm({ ...base, species: 'robusta' }).mg).toBeCloseTo(18 * 8 * 1.6);
    expect(estimateForm({ ...base, decaf: true }).mg).toBeCloseTo(18 * 8 * 0.03);
    expect(estimateForm({ ...base, waterMl: 90 }).mg).toBeCloseTo(estimateForm(base).mg);
  });

  it('builds the stored record', () => {
    const r = toDrinkRecord(initialHomeBrewForm(NOW));
    expect(r).toMatchObject({
      startedAt: NOW,
      durationMin: 5,
      kind: 'homeBrew',
      source: 'default',
      details: {
        method: 'pourOver',
        species: 'arabica',
        decaf: false,
        grams: 12,
        waterMl: 200,
        drunkMl: 200,
        fractionDrunk: 1,
      },
    });
    expect(r.estimate.mg).toBeCloseTo(12 * 9.5);
  });

  it('validates grams and duration', () => {
    const f = initialHomeBrewForm(NOW);
    expect(isFormValid(f)).toBe(true);
    expect(isFormValid({ ...f, grams: 0 })).toBe(false);
    expect(isFormValid({ ...f, durationMin: -1 })).toBe(false);
  });

  it('changes date and time separately', () => {
    const otherDay = new Date(2026, 11, 18, 23, 59);
    expect(withDate(NOW, otherDay)).toBe(new Date(2026, 11, 18, 9, 30).getTime());
    expect(withTime(NOW, new Date(2000, 0, 1, 16, 5))).toBe(new Date(2026, 11, 20, 16, 5).getTime());
  });

  it('every method has a default dose and ratio', () => {
    for (const dose of Object.values(DEFAULT_BREW_DOSE)) {
      expect(dose.grams).toBeGreaterThan(0);
      expect(brewRatio(dose.grams, dose.waterMl)).not.toBeNull();
    }
    expect(brewRatio(18, 300)).toBeCloseTo(16.67, 2);
    expect(brewRatio(0, 300)).toBeNull();
  });

  describe('amount drunk (shared brews)', () => {
    const pot = withWaterMl({ ...initialHomeBrewForm(NOW, 'frenchPress'), grams: 30 }, 500);

    it('defaults to the whole brew and follows the water', () => {
      expect(pot.drunkMl).toBeNull();
      expect(fractionDrunkOf(pot)).toBe(1);
      expect(estimateForm(pot).mg).toBeCloseTo(30 * 8.2);
    });

    it('scales the estimate by ml drunk ÷ brew water', () => {
      const f = withDrunkMl(pot, 200);
      expect(fractionDrunkOf(f)).toBeCloseTo(0.4);
      expect(estimateForm(f).mg).toBeCloseTo(98.4);
      expect(toDrinkRecord(f).details).toMatchObject({ waterMl: 500, drunkMl: 200, fractionDrunk: 0.4 });
    });

    it('treats all of it, or a rounded fl oz value of it, as the whole brew', () => {
      expect(withDrunkMl(pot, 500).drunkMl).toBeNull();
      expect(withDrunkMl(pot, 499).drunkMl).toBeNull();
      expect(withDrunkMl(pot, 490).drunkMl).toBe(490);
    });

    it('keeps the amount when the water grows, resets it when it no longer fits', () => {
      const f = withDrunkMl(pot, 200);
      expect(withWaterMl(f, 600).drunkMl).toBe(200);
      expect(withWaterMl(f, 200).drunkMl).toBeNull();
    });

    it('keeps it across cup methods and resets it for a new dose', () => {
      const f = withDrunkMl(withWaterMl(initialHomeBrewForm(NOW), 500), 200);
      expect(withMethod(f, 'drip').drunkMl).toBe(200);
      expect(withMethod(f, 'espresso').drunkMl).toBeNull();
    });

    it('is not asked for the espresso family or with almost no water', () => {
      const espresso = { ...initialHomeBrewForm(NOW, 'espresso'), drunkMl: 10 };
      expect(asksDrunk(espresso)).toBe(false);
      expect(fractionDrunkOf(espresso)).toBe(1);
      expect(asksDrunk(withWaterMl(pot, 10))).toBe(false);
      expect(toDrinkRecord(espresso).details).toMatchObject({ drunkMl: null, fractionDrunk: 1 });
    });
  });
});
