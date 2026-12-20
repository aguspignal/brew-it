/**
 * What the app reports from the simulation: now, the ±24 h curve, the bedtime value,
 * and when the level drops below the sleep threshold (data.md §1, §2).
 */
import {
  type BodySeries,
  HOUR_MS,
  type Intake,
  MINUTE_MS,
  bodyAt,
  simulateBody,
  timeBelowThreshold,
} from './pharmacokinetics';
import { type MinutesOfDay, atTimeOfDay } from './time-of-day';

export const SLEEP_DEFAULTS = {
  thresholdMg: 60,
  bedtimeStart: 23 * 60,
  bedtimeEnd: 0,
} as const;

/** Range the user can set the sleep threshold in (data.md §2 Sleep threshold). */
export const SLEEP_THRESHOLD_LIMITS = {
  min: 5,
  max: 200,
  step: 5,
} as const;

export type SleepSettings = {
  thresholdMg: number;
  /** Start of the bedtime range, minutes after local midnight. */
  bedtimeStart: MinutesOfDay;
  /** End of the bedtime range; may be past midnight (end < start). */
  bedtimeEnd: MinutesOfDay;
};

/** Length of the bedtime range in minutes (handles ranges that cross midnight). */
export function bedtimeLengthMin(s: SleepSettings): number {
  return (s.bedtimeEnd - s.bedtimeStart + 24 * 60) % (24 * 60);
}

/**
 * The bedtime range that is current or next at `nowMs`: the first one whose end is after now.
 * Returns its start and end (epoch ms).
 */
export function nextBedtime(nowMs: number, s: SleepSettings): { startMs: number; endMs: number } {
  const length = bedtimeLengthMin(s) * MINUTE_MS;
  for (const offset of [-1, 0, 1]) {
    const startMs = atTimeOfDay(nowMs, s.bedtimeStart, offset);
    if (startMs + length > nowMs) return { startMs, endMs: startMs + length };
  }
  // Unreachable: tomorrow's range always ends after now.
  const startMs = atTimeOfDay(nowMs, s.bedtimeStart, 1);
  return { startMs, endMs: startMs + length };
}

/** Bedtime ranges that overlap [fromMs, toMs], oldest first. None if the range has no length. */
export function bedtimesBetween(
  fromMs: number,
  toMs: number,
  s: SleepSettings,
): { startMs: number; endMs: number }[] {
  const length = bedtimeLengthMin(s) * MINUTE_MS;
  if (length <= 0 || toMs <= fromMs) return [];
  const days = Math.ceil((toMs - fromMs) / (24 * HOUR_MS));
  const ranges: { startMs: number; endMs: number }[] = [];
  for (let offset = -1; offset <= days; offset++) {
    const startMs = atTimeOfDay(fromMs, s.bedtimeStart, offset);
    if (startMs < toMs && startMs + length > fromMs) ranges.push({ startMs, endMs: startMs + length });
  }
  return ranges;
}

export type Projection = {
  halfLifeHours: number;
  nowMg: number;
  /** Curve from now − 24 h to now + 24 h, 1-min samples. */
  curve: BodySeries;
  bedtime: { startMs: number; endMs: number; mg: number; overThreshold: boolean };
  /** When the level falls (and stays) below the threshold; null if not within 48 h. */
  belowThresholdAtMs: number | null;
};

/** How far ahead to search for the below-threshold time. */
const THRESHOLD_SEARCH_HOURS = 48;

/** `resetsMs`: times the user reset the level to 0 (data.md §2 Level reset). */
export function project(
  intakes: readonly Intake[],
  halfLifeHours: number,
  sleep: SleepSettings,
  nowMs: number,
  resetsMs: readonly number[] = [],
): Projection {
  const params = { halfLifeHours };

  const bedtime = nextBedtime(nowMs, sleep);
  const horizonEnd = Math.max(nowMs + THRESHOLD_SEARCH_HOURS * HOUR_MS, bedtime.endMs);
  const full = simulateBody(intakes, params, nowMs - 24 * HOUR_MS, horizonEnd, resetsMs);

  const curveLength = 48 * 60 + 1;
  const curve: BodySeries = { ...full, bodyMg: full.bodyMg.subarray(0, curveLength) };

  const bedtimeMg = bodyAt(full, bedtime.startMs) ?? 0;
  const below = timeBelowThreshold(full, sleep.thresholdMg, nowMs);

  return {
    halfLifeHours,
    nowMg: bodyAt(full, nowMs) ?? 0,
    curve,
    bedtime: { ...bedtime, mg: bedtimeMg, overThreshold: bedtimeMg >= sleep.thresholdMg },
    belowThresholdAtMs: below ?? null,
  };
}
