import type { SQLiteDatabase } from 'expo-sqlite';

import { HALF_LIFE_DEFAULT_HOURS, HALF_LIFE_LIMITS } from '@/domain/half-life';
import { ADULT_LIMITS, DAILY_LIMIT_RANGE, type Limits } from '@/domain/limits';
import { SLEEP_DEFAULTS, SLEEP_THRESHOLD_LIMITS, type SleepSettings, validBedtime } from '@/domain/projection';
import {
  DATE_FORMATS,
  type DateFormat,
  LANGUAGE_SETTINGS,
  type LanguageSetting,
  TIME_FORMATS,
  type TimeFormat,
} from '@/i18n/format';

export type VolumeUnit = 'ml' | 'floz';
export const VOLUME_UNITS: readonly VolumeUnit[] = ['ml', 'floz'];

export type Settings = {
  halfLifeHours: number;
  sleep: SleepSettings;
  limits: Limits;
  volumeUnit: VolumeUnit;
  language: LanguageSetting;
  timeFormat: TimeFormat;
  dateFormat: DateFormat;
};

export const DEFAULT_SETTINGS: Settings = {
  halfLifeHours: HALF_LIFE_DEFAULT_HOURS,
  sleep: { ...SLEEP_DEFAULTS },
  limits: { ...ADULT_LIMITS },
  volumeUnit: 'ml',
  language: 'system',
  timeFormat: 'system',
  dateFormat: 'system',
};

type SettingsKey = keyof Settings;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

const oneOf = <T extends string>(allowed: readonly T[], v: unknown, fallback: T): T =>
  (allowed as readonly unknown[]).includes(v) ? (v as T) : fallback;

/** A finite number kept inside [min, max]; the fallback for anything else. */
const numberIn = (v: unknown, fallback: number, min: number, max: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

const minutesOfDay = (v: unknown, fallback: number): number =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) < 24 * 60 ? (v as number) : fallback;

/**
 * Settings from stored values (key → parsed JSON). Anything missing or invalid gets its default,
 * so new settings need no migration. Keys no longer used (e.g. the old `halfLife` profile) are ignored.
 */
export function parseSettings(stored: Partial<Record<string, unknown>>): Settings {
  const d = DEFAULT_SETTINGS;
  const sleep = isRecord(stored.sleep) ? stored.sleep : {};
  const limits = isRecord(stored.limits) ? stored.limits : {};
  return {
    halfLifeHours: numberIn(stored.halfLifeHours, d.halfLifeHours, HALF_LIFE_LIMITS.min, HALF_LIFE_LIMITS.max),
    // A range stored before the length limits existed may be too long; validBedtime repairs it.
    sleep: validBedtime({
      thresholdMg: numberIn(
        sleep.thresholdMg,
        d.sleep.thresholdMg,
        SLEEP_THRESHOLD_LIMITS.min,
        SLEEP_THRESHOLD_LIMITS.max,
      ),
      bedtimeStart: minutesOfDay(sleep.bedtimeStart, d.sleep.bedtimeStart),
      bedtimeEnd: minutesOfDay(sleep.bedtimeEnd, d.sleep.bedtimeEnd),
    }),
    limits: {
      dailyMg: numberIn(limits.dailyMg, d.limits.dailyMg, DAILY_LIMIT_RANGE.min, DAILY_LIMIT_RANGE.max),
      singleDoseMg: numberIn(limits.singleDoseMg, d.limits.singleDoseMg, 1, Number.MAX_SAFE_INTEGER),
    },
    volumeUnit: oneOf(VOLUME_UNITS, stored.volumeUnit, d.volumeUnit),
    language: oneOf(LANGUAGE_SETTINGS, stored.language, d.language),
    timeFormat: oneOf(TIME_FORMATS, stored.timeFormat, d.timeFormat),
    dateFormat: oneOf(DATE_FORMATS, stored.dateFormat, d.dateFormat),
  };
}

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
  return parseSettings(stored);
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
