/** Daily totals against intake guidelines (data.md §2 Daily limits). Days start at local midnight. */
import type { Intake } from './pharmacokinetics';
import { startOfLocalDay } from './time-of-day';

export const ADULT_LIMITS = {
  dailyMg: 400,
  singleDoseMg: 200,
} as const;

export type Limits = { dailyMg: number; singleDoseMg: number };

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
