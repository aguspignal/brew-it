import {
  HOUR_MS,
  type Intake,
  MINUTE_MS,
  PK_DEFAULTS,
  bodyAt,
  simulateBody,
  timeBelowThreshold,
} from './pharmacokinetics';

const T0 = new Date(2026, 0, 15, 15, 0).getTime(); // 15:00 local
const at = (h: number, m = 0) => T0 + h * HOUR_MS + m * MINUTE_MS;

/** Closed-form one-compartment solution for an instant dose. */
function bateman(doseMg: number, hours: number, halfLife: number) {
  const ka = PK_DEFAULTS.kaPerHour;
  const ke = Math.LN2 / halfLife;
  const f = PK_DEFAULTS.absorbedFraction;
  return ((doseMg * f * ka) / (ka - ke)) * (Math.exp(-ke * hours) - Math.exp(-ka * hours));
}

describe('simulateBody', () => {
  it('data.md check: 150 mg at 15:00, 5 h half-life → ≈50 mg at 23:00', () => {
    const series = simulateBody([{ startMs: T0, durationMin: 0, mg: 150 }], { halfLifeHours: 5 }, T0, at(8));
    const mg = bodyAt(series, at(8))!;
    expect(mg).toBeGreaterThan(48.5);
    expect(mg).toBeLessThan(51.5);
  });

  it('matches the closed-form solution for an instant dose', () => {
    const series = simulateBody([{ startMs: T0, durationMin: 0, mg: 200 }], { halfLifeHours: 5 }, T0, at(24));
    for (const h of [0.25, 0.5, 1, 2, 6, 12, 24]) {
      expect(bodyAt(series, at(h))!).toBeCloseTo(bateman(200, h, 5), 6);
    }
  });

  it('peaks at ~40 min', () => {
    const series = simulateBody([{ startMs: T0, durationMin: 0, mg: 100 }], { halfLifeHours: 5 }, T0, at(3));
    let peakIdx = 0;
    series.bodyMg.forEach((v, i) => {
      if (v > series.bodyMg[peakIdx]) peakIdx = i;
    });
    expect(peakIdx).toBeGreaterThanOrEqual(35);
    expect(peakIdx).toBeLessThanOrEqual(45);
  });

  it('is zero before the first drink', () => {
    const series = simulateBody([{ startMs: at(1), durationMin: 0, mg: 100 }], { halfLifeHours: 5 }, T0, at(2));
    expect(bodyAt(series, T0)).toBe(0);
    expect(bodyAt(series, at(0, 59))).toBe(0);
    expect(bodyAt(series, at(1, 30))!).toBeGreaterThan(0);
  });

  it('spreading a drink over its duration lowers and delays the peak but keeps the total', () => {
    const instant = simulateBody([{ startMs: T0, durationMin: 0, mg: 100 }], { halfLifeHours: 5 }, T0, at(48));
    const sipped = simulateBody([{ startMs: T0, durationMin: 60, mg: 100 }], { halfLifeHours: 5 }, T0, at(48));
    const peak = (s: typeof instant) => s.bodyMg.reduce((a, b) => Math.max(a, b), 0);
    const argPeak = (s: typeof instant) => s.bodyMg.indexOf(peak(s));
    expect(peak(sipped)).toBeLessThan(peak(instant));
    expect(argPeak(sipped)).toBeGreaterThan(argPeak(instant));
    // Area under the curve = dose·F/ke for both.
    const auc = (s: typeof instant) => s.bodyMg.reduce((a, b) => a + b, 0) / 60;
    expect(auc(sipped) / auc(instant)).toBeCloseTo(1, 2);
  });

  it('sums drinks (superposition)', () => {
    const a: Intake = { startMs: T0, durationMin: 10, mg: 80 };
    const b: Intake = { startMs: at(2), durationMin: 20, mg: 120 };
    const p = { halfLifeHours: 5 };
    const both = simulateBody([a, b], p, T0, at(10));
    const onlyA = simulateBody([a], p, T0, at(10));
    const onlyB = simulateBody([b], p, T0, at(10));
    both.bodyMg.forEach((v, i) => expect(v).toBeCloseTo(onlyA.bodyMg[i] + onlyB.bodyMg[i], 9));
  });

  it('includes drinks from before the window', () => {
    const series = simulateBody([{ startMs: T0, durationMin: 0, mg: 150 }], { halfLifeHours: 5 }, at(8), at(9));
    expect(bodyAt(series, at(8))!).toBeCloseTo(bateman(150, 8, 5), 6);
  });

  it('a longer half-life leaves more caffeine', () => {
    const intakes = [{ startMs: T0, durationMin: 0, mg: 150 }];
    const fast = bodyAt(simulateBody(intakes, { halfLifeHours: 3 }, T0, at(8)), at(8))!;
    const slow = bodyAt(simulateBody(intakes, { halfLifeHours: 8 }, T0, at(8)), at(8))!;
    expect(slow).toBeGreaterThan(fast);
  });

  it('rejects a non-positive half-life', () => {
    expect(() => simulateBody([], { halfLifeHours: 0 }, T0, at(1))).toThrow();
  });
});

describe('simulateBody with level resets', () => {
  const p = { halfLifeHours: 5 };
  const coffee: Intake = { startMs: T0, durationMin: 0, mg: 150 };

  it('drops the level to 0 at the reset and keeps it there without new drinks', () => {
    const series = simulateBody([coffee], p, T0, at(6), [at(2)]);
    expect(bodyAt(series, at(1, 59))!).toBeGreaterThan(100);
    expect(bodyAt(series, at(2))).toBe(0);
    expect(bodyAt(series, at(5))).toBe(0);
  });

  it('counts drinks after the reset as if nothing came before', () => {
    const later: Intake = { startMs: at(3), durationMin: 10, mg: 80 };
    const withReset = simulateBody([coffee, later], p, T0, at(8), [at(2)]);
    const onlyLater = simulateBody([later], p, T0, at(8));
    for (const h of [3, 4, 6, 8]) {
      expect(bodyAt(withReset, at(h))!).toBeCloseTo(bodyAt(onlyLater, at(h))!, 9);
    }
  });

  it('keeps the part of a drink swallowed after the reset', () => {
    const sipped: Intake = { startMs: T0, durationMin: 60, mg: 120 };
    const series = simulateBody([sipped], p, T0, at(3), [at(0, 30)]);
    expect(bodyAt(series, at(0, 30))).toBe(0);
    expect(bodyAt(series, at(1))!).toBeGreaterThan(0);
    expect(bodyAt(series, at(1))!).toBeLessThan(bodyAt(simulateBody([sipped], p, T0, at(3)), at(1))!);
  });

  it('applies a reset from before the window', () => {
    const series = simulateBody([coffee], p, at(4), at(5), [at(2)]);
    expect(bodyAt(series, at(4))).toBe(0);
  });

  it('does not clear a drink logged after the reset, even if it started before it', () => {
    // Reset at 2 h, then a coffee from T0 logged at 3 h: it counts as if there was no reset.
    const loggedLate: Intake = { ...coffee, loggedMs: at(3) };
    const withReset = simulateBody([loggedLate], p, T0, at(6), [at(2)]);
    const without = simulateBody([coffee], p, T0, at(6));
    expect(Array.from(withReset.bodyMg)).toEqual(Array.from(without.bodyMg));
  });

  it('clears only the drinks logged before each reset', () => {
    const early: Intake = { ...coffee, loggedMs: T0 };
    const late: Intake = { startMs: at(1), durationMin: 10, mg: 80, loggedMs: at(3) };
    const both = simulateBody([early, late], p, T0, at(8), [at(2)]);
    const onlyLate = simulateBody([late], p, T0, at(8));
    expect(bodyAt(both, at(1, 59))!).toBeGreaterThan(bodyAt(onlyLate, at(1, 59))!);
    for (const h of [2, 4, 8]) {
      expect(bodyAt(both, at(h))!).toBeCloseTo(bodyAt(onlyLate, at(h))!, 9);
    }
    // A second reset after the late drink was logged clears it too.
    expect(bodyAt(simulateBody([early, late], p, T0, at(8), [at(2), at(4)]), at(4))).toBe(0);
  });

  it('ignores a reset before any drink', () => {
    const withReset = simulateBody([coffee], p, T0, at(6), [T0 - HOUR_MS]);
    const without = simulateBody([coffee], p, T0, at(6));
    expect(Array.from(withReset.bodyMg)).toEqual(Array.from(without.bodyMg));
  });
});

describe('timeBelowThreshold', () => {
  const series = simulateBody([{ startMs: T0, durationMin: 0, mg: 150 }], { halfLifeHours: 5 }, T0, at(24));

  it('finds when the level falls below the threshold for good', () => {
    const t = timeBelowThreshold(series, 60, T0)!;
    // 148.5·1.024·e^(−ke·t) = 60 → t ≈ 6.7 h
    expect((t - T0) / HOUR_MS).toBeGreaterThan(6.4);
    expect((t - T0) / HOUR_MS).toBeLessThan(7);
    expect(bodyAt(series, t)!).toBeLessThan(60);
    expect(bodyAt(series, t - MINUTE_MS)!).toBeGreaterThanOrEqual(60);
  });

  it('ignores the moment before the drink kicks in', () => {
    // At T0 the level is 0 (< 60) but it rises above later, so the answer is after the peak.
    expect(timeBelowThreshold(series, 60, T0)!).toBeGreaterThan(at(1));
  });

  it('returns undefined if the level never drops below within the series', () => {
    expect(timeBelowThreshold(series, 1, T0)).toBeUndefined();
  });
});
