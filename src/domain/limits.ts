/** Daily totals against intake guidelines (data.md §2 Daily limits). Days start at local midnight. */
import type { Intake } from './pharmacokinetics';
import { atTimeOfDay, startOfLocalDay } from './time-of-day';

export const ADULT_LIMITS = {
  dailyMg: 400,
  singleDoseMg: 200,
} as const;

export type Limits = { dailyMg: number; singleDoseMg: number };

/** Range of the daily limit the user can set (app decision). */
export const DAILY_LIMIT_RANGE = {
  min: 50,
  max: 600,
  step: 25,
} as const;

/** Total mg logged on the local calendar day containing `dayMs`. A drink counts on the day it started. */
export function dailyTotalMg(intakes: readonly Intake[], dayMs: number): number {
  const start = startOfLocalDay(dayMs);
  return intakes
    .filter((i) => startOfLocalDay(i.startMs) === start)
    .reduce((sum, i) => sum + i.mg, 0);
}

/** Totals per local day (key = local midnight, epoch ms). */
export function dailyTotals(intakes: readonly Intake[]): Map<number, number> {
  const totals = new Map<number, number>();
  for (const i of intakes) {
    const day = startOfLocalDay(i.startMs);
    totals.set(day, (totals.get(day) ?? 0) + i.mg);
  }
  return totals;
}

/**
 * Totals for the `days` local days that end with the day of `nowMs`, oldest first.
 * Days without drinks are 0 mg.
 */
export function recentDailyTotals(
  intakes: readonly Intake[],
  nowMs: number,
  days: number,
): { dayMs: number; mg: number }[] {
  const totals = dailyTotals(intakes);
  return Array.from({ length: days }, (_, i) => {
    const dayMs = atTimeOfDay(nowMs, 0, i - (days - 1));
    return { dayMs, mg: totals.get(dayMs) ?? 0 };
  });
}

export function isOverSingleDose(mg: number, limits: Limits = ADULT_LIMITS): boolean {
  return mg > limits.singleDoseMg;
}

export function dailyStatus(totalMg: number, limits: Limits = ADULT_LIMITS) {
  return {
    totalMg,
    limitMg: limits.dailyMg,
    fraction: totalMg / limits.dailyMg,
    over: totalMg > limits.dailyMg,
  };
}
