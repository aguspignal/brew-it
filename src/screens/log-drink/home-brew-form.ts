/** State and rules of the home-brew logging form. Pure, so it can be unit tested. */
import type { Estimate } from '@/domain/drinks/estimate';
import {
  type BeanSpecies,
  type BrewMethod,
  DEFAULT_BREW_DOSE,
  DEFAULT_DRINK_DURATION_MIN,
  SHARED_BREW_METHODS,
  estimateHomeBrew,
  fractionFromVolumes,
  robustaShareOf,
} from '@/domain/drinks/home-brew';
import type { LoggedDrink } from '@/storage/drinks-repo';

export type HomeBrewForm = {
  method: BrewMethod;
  species: BeanSpecies;
  decaf: boolean;
  grams: number;
  waterMl: number;
  /** ml of the brew the user drank; null = all of it (follows the water). */
  drunkMl: number | null;
  /** Epoch ms when drinking started. */
  startedAt: number;
  durationMin: number;
};

export const FORM_LIMITS = {
  grams: { min: 1, max: 500, step: 1 },
  waterMl: { min: 0, max: 3000, step: 10 },
  waterFloz: { step: 0.5 },
  drunkMl: { min: 10, step: 10 },
  drunkFloz: { min: 0.5, step: 0.5 },
  durationMin: { min: 0, max: 480, step: 5 },
} as const;

export const DEFAULT_METHOD: BrewMethod = 'pourOver';

export function initialHomeBrewForm(nowMs: number, method: BrewMethod = DEFAULT_METHOD): HomeBrewForm {
  return {
    method,
    species: 'arabica',
    decaf: false,
    ...DEFAULT_BREW_DOSE[method],
    drunkMl: null,
    startedAt: nowMs,
    durationMin: DEFAULT_DRINK_DURATION_MIN,
  };
}

/**
 * Switching method prefills the new method's dose only when its default differs from the old
 * one's (e.g. V60 → espresso), so edited grams, water and amount drunk survive a switch between
 * cup methods. A new dose resets the amount drunk to the whole brew.
 */
export function withMethod(form: HomeBrewForm, method: BrewMethod): HomeBrewForm {
  const from = DEFAULT_BREW_DOSE[form.method];
  const to = DEFAULT_BREW_DOSE[method];
  const sameDefault = from.grams === to.grams && from.waterMl === to.waterMl;
  return sameDefault ? { ...form, method } : { ...form, method, ...to, drunkMl: null };
}

/**
 * An amount drunk this close to the brew water counts as all of it, so a value rounded for
 * the fl oz display (0.1 fl oz ≈ 3 ml) still snaps to the whole brew.
 */
const WHOLE_BREW_TOLERANCE_ML = 1.5;

/** Sets the water; an amount drunk that no longer fits goes back to the whole brew. */
export function withWaterMl(form: HomeBrewForm, waterMl: number): HomeBrewForm {
  const fits = form.drunkMl != null && form.drunkMl < waterMl - WHOLE_BREW_TOLERANCE_ML;
  return { ...form, waterMl, drunkMl: fits ? form.drunkMl : null };
}

/** Sets the amount drunk; all of the brew (or more) is stored as null. */
export function withDrunkMl(form: HomeBrewForm, drunkMl: number): HomeBrewForm {
  const whole = drunkMl >= form.waterMl - WHOLE_BREW_TOLERANCE_ML;
  return { ...form, drunkMl: whole ? null : Math.max(0, drunkMl) };
}

/** The form asks how much was drunk for shared-brew methods with enough water to split. */
export function asksDrunk(form: HomeBrewForm): boolean {
  return SHARED_BREW_METHODS.includes(form.method) && form.waterMl > FORM_LIMITS.drunkMl.min;
}

/** ml drunk, never more than the brew. */
export function drunkMlOf(form: HomeBrewForm): number {
  return Math.min(form.drunkMl ?? form.waterMl, form.waterMl);
}

/** Share of the brew drunk (data.md §3a fraction_drunk); 1 when the form does not ask. */
export function fractionDrunkOf(form: HomeBrewForm): number {
  return asksDrunk(form) ? fractionFromVolumes(drunkMlOf(form), form.waterMl) : 1;
}

export function estimateForm(form: HomeBrewForm): Estimate {
  return estimateHomeBrew({
    method: form.method,
    grams: form.grams,
    robustaShare: robustaShareOf(form.species),
    decaf: form.decaf,
    fractionDrunk: fractionDrunkOf(form),
  });
}

export function isFormValid(form: HomeBrewForm): boolean {
  return (
    form.grams >= FORM_LIMITS.grams.min &&
    form.grams <= FORM_LIMITS.grams.max &&
    form.waterMl >= FORM_LIMITS.waterMl.min &&
    form.durationMin >= FORM_LIMITS.durationMin.min &&
    Number.isFinite(form.startedAt)
  );
}

/** The record to store for this form. */
export function toDrinkRecord(form: HomeBrewForm): Omit<LoggedDrink, 'id' | 'createdAt'> {
  return {
    startedAt: form.startedAt,
    durationMin: Math.round(form.durationMin),
    estimate: estimateForm(form),
    kind: 'homeBrew',
    source: 'default',
    label: null,
    details: {
      method: form.method,
      species: form.species,
      decaf: form.decaf,
      grams: form.grams,
      waterMl: form.waterMl,
      drunkMl: asksDrunk(form) ? drunkMlOf(form) : null,
      fractionDrunk: fractionDrunkOf(form),
    },
  };
}

/** Keeps the time of day of `startedAt` and moves it to the calendar day of `day`. */
export function withDate(startedAt: number, day: Date): number {
  const d = new Date(startedAt);
  d.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
  return d.getTime();
}

/** Keeps the calendar day of `startedAt` and sets its hour and minute from `time`. */
export function withTime(startedAt: number, time: Date): number {
  const d = new Date(startedAt);
  d.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return d.getTime();
}
