/** Personal half-life: one value in hours, set by the user (data.md §2 Defaults). */

export const HALF_LIFE_DEFAULT_HOURS = 5;

/** The setting stays inside the normal adult range (data.md §2 Defaults). */
export const HALF_LIFE_LIMITS = {
  min: 1.5,
  max: 9.5,
  step: 0.5,
} as const;

/** Keeps a half-life inside the allowed range; anything that is not a finite number gives the default. */
export function clampHalfLifeHours(hours: number): number {
  if (!Number.isFinite(hours)) return HALF_LIFE_DEFAULT_HOURS;
  return Math.min(HALF_LIFE_LIMITS.max, Math.max(HALF_LIFE_LIMITS.min, hours));
}
