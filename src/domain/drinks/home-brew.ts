/**
 * Home brewing estimate (data.md §3a):
 *   mg = grams_of_coffee × yield[method] × species_factor × decaf_factor × fraction_drunk
 */
import { type Estimate, withBand } from './estimate';

/** mg of caffeine extracted per gram of dry ground coffee (arabica). */
export const BREW_YIELD_MG_PER_G = {
  pourOver: 9.5,
  drip: 10,
  aeropress: 10,
  frenchPress: 8.2,
  coldBrew: 9.7,
  moka: 10,
  espresso: 8,
  lungo: 10,
  ristretto: 5,
} as const;

export type BrewMethod = keyof typeof BREW_YIELD_MG_PER_G;

/** Methods that often make a batch to share: ask how much of it was drunk. */
export const SHARED_BREW_METHODS: readonly BrewMethod[] = ['moka', 'frenchPress', 'coldBrew'];

export const ROBUSTA_FACTOR = 1.6;
export const DECAF_FACTOR = 0.03;
/** Never estimate above this much caffeine per gram of roasted coffee. */
export const MAX_MG_PER_G = { arabica: 13, robusta: 26 } as const;
/** Fallback when the user measures by scoop. */
export const GRAMS_PER_LEVEL_TABLESPOON = 5;
/** Bean variation dominates; every home-brew estimate shows this band. */
export const HOME_BREW_BAND = 0.25;

export type HomeBrewInput = {
  method: BrewMethod;
  /** Dry ground coffee, grams. */
  grams: number;
  /** 0 = pure arabica, 1 = pure robusta. */
  robustaShare?: number;
  decaf?: boolean;
  /** 0–1, for shared brews. Defaults to 1. */
  fractionDrunk?: number;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 1 + 0.6 × robusta_share (1.0 for arabica, 1.6 for robusta). */
export function speciesFactor(robustaShare: number): number {
  return 1 + (ROBUSTA_FACTOR - 1) * clamp01(robustaShare);
}

/** Sanity cap per gram, interpolated between arabica and robusta. */
export function maxMgPerGram(robustaShare: number): number {
  const r = clamp01(robustaShare);
  return MAX_MG_PER_G.arabica + (MAX_MG_PER_G.robusta - MAX_MG_PER_G.arabica) * r;
}

export function tablespoonsToGrams(tablespoons: number): number {
  return tablespoons * GRAMS_PER_LEVEL_TABLESPOON;
}

export function estimateHomeBrew(input: HomeBrewInput): Estimate {
  const grams = Math.max(0, input.grams);
  const robusta = input.robustaShare ?? 0;
  const fraction = clamp01(input.fractionDrunk ?? 1);
  const decaf = input.decaf ? DECAF_FACTOR : 1;
  const cap = maxMgPerGram(robusta);

  const perGram = BREW_YIELD_MG_PER_G[input.method] * speciesFactor(robusta);
  const scale = grams * decaf * fraction;
  const band = withBand(perGram, HOME_BREW_BAND);

  return {
    mg: Math.min(band.mg, cap) * scale,
    lowMg: Math.min(band.lowMg, cap) * scale,
    highMg: Math.min(band.highMg, cap) * scale,
  };
}
