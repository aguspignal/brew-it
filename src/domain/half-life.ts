/** Personal half-life (data.md §2 Defaults). */

export const HALF_LIFE_PRESETS = {
  fast: 3,
  typical: 5,
  slow: 8,
} as const;

export type HalfLifePreset = keyof typeof HALF_LIFE_PRESETS;

export const HALF_LIFE_MODIFIERS = {
  smoker: 0.65,
  birthControlPill: 1.5,
} as const;

/** Pregnancy half-life is set by the user, up to this many hours. */
export const PREGNANCY_MAX_HALF_LIFE_HOURS = 15;
export const PREGNANCY_MIN_HALF_LIFE_HOURS = 1.5;

export type HalfLifeProfile = {
  preset: HalfLifePreset;
  smoker: boolean;
  birthControlPill: boolean;
  /** When set, the user's pregnancy half-life replaces the preset and modifiers. */
  pregnancyHalfLifeHours: number | null;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Preset × stacking modifiers (smoker, pill); a pregnancy value overrides everything. */
export function effectiveHalfLifeHours(profile: HalfLifeProfile): number {
  if (profile.pregnancyHalfLifeHours != null) {
    return clamp(
      profile.pregnancyHalfLifeHours,
      PREGNANCY_MIN_HALF_LIFE_HOURS,
      PREGNANCY_MAX_HALF_LIFE_HOURS,
    );
  }
  let h: number = HALF_LIFE_PRESETS[profile.preset];
  if (profile.smoker) h *= HALF_LIFE_MODIFIERS.smoker;
  if (profile.birthControlPill) h *= HALF_LIFE_MODIFIERS.birthControlPill;
  return h;
}
