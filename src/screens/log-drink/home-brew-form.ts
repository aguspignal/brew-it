/** State and rules of the home-brew logging form. Pure, so it can be unit tested. */
import type { Estimate } from '@/domain/drinks/estimate';
import {
  type BeanSpecies,
  type BrewMethod,
  DEFAULT_BREW_DOSE,
  DEFAULT_DRINK_DURATION_MIN,
  estimateHomeBrew,
  robustaShareOf,
} from '@/domain/drinks/home-brew';
import type { LoggedDrink } from '@/storage/drinks-repo';

export type HomeBrewForm = {
  method: BrewMethod;
  species: BeanSpecies;
  decaf: boolean;
  grams: number;
  waterMl: number;
  /** Epoch ms when drinking started. */
  startedAt: number;
  durationMin: number;
};

export const FORM_LIMITS = {
  grams: { min: 1, max: 500, step: 1 },
  waterMl: { min: 0, max: 3000, step: 10 },
  waterFloz: { step: 0.5 },
  durationMin: { min: 0, max: 480, step: 5 },
} as const;

export const DEFAULT_METHOD: BrewMethod = 'pourOver';

export function initialHomeBrewForm(nowMs: number, method: BrewMethod = DEFAULT_METHOD): HomeBrewForm {
  return {
    method,
    species: 'arabica',
    decaf: false,
    ...DEFAULT_BREW_DOSE[method],
    startedAt: nowMs,
    durationMin: DEFAULT_DRINK_DURATION_MIN,
  };
}

/**
 * Switching method prefills the new method's dose only when its default differs from the old
 * one's (e.g. V60 → espresso), so edited grams and water survive a switch between cup methods.
 */
export function withMethod(form: HomeBrewForm, method: BrewMethod): HomeBrewForm {
  const from = DEFAULT_BREW_DOSE[form.method];
  const to = DEFAULT_BREW_DOSE[method];
  const sameDefault = from.grams === to.grams && from.waterMl === to.waterMl;
  return sameDefault ? { ...form, method } : { ...form, method, ...to };
}

export function estimateForm(form: HomeBrewForm): Estimate {
  return estimateHomeBrew({
    method: form.method,
    grams: form.grams,
    robustaShare: robustaShareOf(form.species),
    decaf: form.decaf,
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
