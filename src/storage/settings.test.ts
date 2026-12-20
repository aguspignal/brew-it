import { DEFAULT_SETTINGS, parseSettings } from './settings';

describe('parseSettings', () => {
  it('gives the defaults when nothing is stored', () => {
    expect(parseSettings({})).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.halfLifeHours).toBe(5);
    expect(DEFAULT_SETTINGS.sleep).toEqual({ thresholdMg: 60, bedtimeStart: 23 * 60, bedtimeEnd: 0 });
    expect(DEFAULT_SETTINGS.limits.dailyMg).toBe(400);
  });

  it('keeps a valid daily limit and clamps one out of range', () => {
    expect(parseSettings({ limits: { dailyMg: 300 } }).limits.dailyMg).toBe(300);
    expect(parseSettings({ limits: { dailyMg: 5 } }).limits.dailyMg).toBe(50);
    expect(parseSettings({ limits: { dailyMg: 5000 } }).limits.dailyMg).toBe(600);
    expect(parseSettings({ limits: { dailyMg: 'lots' } }).limits.dailyMg).toBe(400);
  });

  it('keeps valid stored values', () => {
    const s = parseSettings({
      halfLifeHours: 6.5,
      sleep: { thresholdMg: 40, bedtimeStart: 22 * 60 + 30, bedtimeEnd: 60 },
      volumeUnit: 'floz',
      language: 'es',
      timeFormat: 'h12',
      dateFormat: 'monthFirst',
    });
    expect(s.halfLifeHours).toBe(6.5);
    expect(s.sleep).toEqual({ thresholdMg: 40, bedtimeStart: 22 * 60 + 30, bedtimeEnd: 60 });
    expect(s.volumeUnit).toBe('floz');
    expect(s.language).toBe('es');
    expect(s.timeFormat).toBe('h12');
    expect(s.dateFormat).toBe('monthFirst');
  });

  it('repairs a stored bedtime range that is too long', () => {
    const s = parseSettings({ sleep: { thresholdMg: 60, bedtimeStart: 23 * 60, bedtimeEnd: 22 * 60 } });
    expect(s.sleep).toEqual({ thresholdMg: 60, bedtimeStart: 23 * 60, bedtimeEnd: 0 });
  });

  it('clamps numbers into their ranges', () => {
    const s = parseSettings({ halfLifeHours: 30, sleep: { thresholdMg: 0 } });
    expect(s.halfLifeHours).toBe(9.5);
    expect(s.sleep.thresholdMg).toBe(5);
  });

  it('falls back to the default for invalid values', () => {
    const s = parseSettings({
      halfLifeHours: 'five',
      sleep: { bedtimeStart: 1440, bedtimeEnd: 12.5 },
      volumeUnit: 'cups',
      language: 'fr',
      timeFormat: 24,
      dateFormat: null,
    });
    expect(s.halfLifeHours).toBe(DEFAULT_SETTINGS.halfLifeHours);
    expect(s.sleep).toEqual(DEFAULT_SETTINGS.sleep);
    expect(s.volumeUnit).toBe('ml');
    expect(s.language).toBe('system');
    expect(s.timeFormat).toBe('system');
    expect(s.dateFormat).toBe('system');
  });

  it('ignores the old half-life profile', () => {
    const s = parseSettings({ halfLife: { preset: 'slow', smoker: true } });
    expect(s.halfLifeHours).toBe(5);
    expect(s).not.toHaveProperty('halfLife');
  });
});
