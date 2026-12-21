/**
 * Home brewing estimate (data.md §3a):
 *   mg = grams_of_coffee × yield[method] × species_factor × decaf_factor × fraction_drunk
 */
import { type Estimate, withBand } from './estimate';

/** mg of caffeine extracted per gram of dry ground coffee (arabica). */
export const BREW_YIELD_MG_PER_G = {
  pourOver: 9.5,
  drip: 10,
  aeropress: 9.7,
  frenchPress: 8.2,
  coldBrew: 9.7,
  moka: 10,
  espresso: 8,
  lungo: 10,
  ristretto: 6,
} as const;

export type BrewMethod = keyof typeof BREW_YIELD_MG_PER_G;

/** Prefilled dose when logging, for every method except the espresso family. */
const DEFAULT_CUP_DOSE = { grams: 12, waterMl: 200 } as const;

/** Prefilled dose per method when logging (app defaults). Espresso uses a common 18 g double shot. */
export const DEFAULT_BREW_DOSE: Record<BrewMethod, { grams: number; waterMl: number }> = {
  pourOver: DEFAULT_CUP_DOSE,
  drip: DEFAULT_CUP_DOSE,
  aeropress: DEFAULT_CUP_DOSE,
  frenchPress: DEFAULT_CUP_DOSE,
  coldBrew: DEFAULT_CUP_DOSE,
  moka: DEFAULT_CUP_DOSE,
  espresso: { grams: 18, waterMl: 36 }, // ≈1:2 (data.md)
  lungo: { grams: 18, waterMl: 45 }, // ≈1:2.5 (data.md)
  ristretto: { grams: 18, waterMl: 18 }, // ≈1:1 (data.md)
};

/** Default time over which a coffee is drunk, for every method. */
export const DEFAULT_DRINK_DURATION_MIN = 5;

export type BeanSpecies = 'arabica' | 'robusta';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const robustaShareOf = (species: BeanSpecies) => (species === 'robusta' ? 1 : 0);

/** Brew ratio as ml of water per gram of coffee (e.g. 16.7 for 18 g / 300 ml); null if grams is 0. */
export function brewRatio(grams: number, waterMl: number): number | null {
  return grams > 0 ? waterMl / grams : null;
}

/**
 * Methods whose brew can be shared, so logging asks how much of it was drunk:
 * every method except the espresso family, which is a single serving (app decision).
 */
export const SHARED_BREW_METHODS: readonly BrewMethod[] = [
  'pourOver',
  'drip',
  'aeropress',
  'frenchPress',
  'coldBrew',
  'moka',
];

/**
 * fraction_drunk from volumes: ml drunk ÷ brew water, clamped to 0–1; 1 when there is no water.
 * A plain ratio: the water the wet grounds keep is ignored (app decision).
 */
export function fractionFromVolumes(drunkMl: number, brewMl: number): number {
  return brewMl > 0 ? clamp01(drunkMl / brewMl) : 1;
}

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
