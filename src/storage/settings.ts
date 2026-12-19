import type { SQLiteDatabase } from 'expo-sqlite';

import type { HalfLifeProfile } from '@/domain/half-life';
import { ADULT_LIMITS, type Limits } from '@/domain/limits';
import { SLEEP_DEFAULTS, type SleepSettings } from '@/domain/projection';

export type VolumeUnit = 'ml' | 'floz';

export type Settings = {
  halfLife: HalfLifeProfile;
  sleep: SleepSettings;
  limits: Limits;
  volumeUnit: VolumeUnit;
};

export const DEFAULT_SETTINGS: Settings = {
  halfLife: { preset: 'typical', smoker: false, birthControlPill: false, pregnancyHalfLifeHours: null },
  sleep: { ...SLEEP_DEFAULTS },
  limits: { ...ADULT_LIMITS },
  volumeUnit: 'ml',
};

type SettingsKey = keyof Settings;

/** Loads settings, filling anything missing with defaults (so new settings need no migration). */
export async function loadSettings(db: SQLiteDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const stored: Partial<Record<string, unknown>> = {};
  for (const r of rows) {
    try {
      stored[r.key] = JSON.parse(r.value);
    } catch {
      // Ignore a corrupt value and fall back to the default.
    }
  }
  const merge = <K extends SettingsKey>(key: K): Settings[K] => {
    const def = DEFAULT_SETTINGS[key];
    const v = stored[key];
    if (v === undefined) return def;
    return typeof def === 'object' && def !== null && typeof v === 'object' && v !== null
      ? ({ ...def, ...v } as Settings[K])
      : (v as Settings[K]);
  };
  return {
    halfLife: merge('halfLife'),
    sleep: merge('sleep'),
    limits: merge('limits'),
    volumeUnit: merge('volumeUnit'),
  };
}

export async function saveSetting<K extends SettingsKey>(
  db: SQLiteDatabase,
  key: K,
  value: Settings[K],
): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value),
  );
}
