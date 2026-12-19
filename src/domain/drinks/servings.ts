/**
 * Serving defaults for cafés, instant coffee and capsules (data.md §3b).
 * Display names live in i18n under `drinks.<id>`.
 */
import { type Estimate, scaleEstimate, withBand, withRange } from './estimate';

/** Band used when no published range exists. */
export const SERVING_DEFAULT_BAND = 0.25;

export type ServingCategory = 'brewed' | 'espresso' | 'instant' | 'capsule';

export type ServingDrink = {
  id: string;
  category: ServingCategory;
  /** Reference serving volume, ml. null = one pod / one serving. */
  servingMl: number | null;
  mg: number;
  /** Published or measured min–max, if known. */
  rangeMg?: readonly [number, number];
  /** Whether mg scales linearly with the volume drunk. */
  scalesWithVolume: boolean;
};

const s = (d: ServingDrink) => d;

export const SERVINGS = {
  brewedCoffee: s({ id: 'brewedCoffee', category: 'brewed', servingMl: 237, mg: 96, scalesWithVolume: true }),
  filterCoffeeEu: s({ id: 'filterCoffeeEu', category: 'brewed', servingMl: 200, mg: 90, scalesWithVolume: true }),
  brewedDecaf: s({ id: 'brewedDecaf', category: 'brewed', servingMl: 237, mg: 2, scalesWithVolume: true }),

  espressoSingle: s({ id: 'espressoSingle', category: 'espresso', servingMl: 30, mg: 63, scalesWithVolume: false }),
  espressoDouble: s({ id: 'espressoDouble', category: 'espresso', servingMl: 60, mg: 126, scalesWithVolume: false }),
  decafEspresso: s({ id: 'decafEspresso', category: 'espresso', servingMl: 30, mg: 1, scalesWithVolume: false }),

  instantCoffee: s({ id: 'instantCoffee', category: 'instant', servingMl: 237, mg: 62, scalesWithVolume: true }),

  nespressoOriginalEspresso: s({ id: 'nespressoOriginalEspresso', category: 'capsule', servingMl: 40, mg: 60, rangeMg: [50, 130], scalesWithVolume: false }),
  nespressoOriginalLungo: s({ id: 'nespressoOriginalLungo', category: 'capsule', servingMl: 110, mg: 80, rangeMg: [70, 110], scalesWithVolume: false }),
  nespressoOriginalDecaf: s({ id: 'nespressoOriginalDecaf', category: 'capsule', servingMl: null, mg: 3, rangeMg: [2, 4], scalesWithVolume: false }),
  nespressoVertuoEspresso: s({ id: 'nespressoVertuoEspresso', category: 'capsule', servingMl: null, mg: 105, rangeMg: [60, 150], scalesWithVolume: false }),
  nespressoVertuoDouble: s({ id: 'nespressoVertuoDouble', category: 'capsule', servingMl: null, mg: 145, rangeMg: [130, 160], scalesWithVolume: false }),
  nespressoVertuoGranLungo: s({ id: 'nespressoVertuoGranLungo', category: 'capsule', servingMl: null, mg: 160, rangeMg: [120, 200], scalesWithVolume: false }),
  nespressoVertuoMug: s({ id: 'nespressoVertuoMug', category: 'capsule', servingMl: null, mg: 165, rangeMg: [130, 200], scalesWithVolume: false }),
  nespressoVertuoAlto: s({ id: 'nespressoVertuoAlto', category: 'capsule', servingMl: null, mg: 180, rangeMg: [160, 200], scalesWithVolume: false }),
  nespressoVertuoDecaf: s({ id: 'nespressoVertuoDecaf', category: 'capsule', servingMl: null, mg: 8, rangeMg: [4, 12], scalesWithVolume: false }),
} as const satisfies Record<string, ServingDrink>;

export type ServingId = keyof typeof SERVINGS;

/** Espresso-based milk/water drinks: caffeine = shots × espresso. */
export const ESPRESSO_DRINKS = ['latte', 'cappuccino', 'flatWhite', 'cortado', 'americano'] as const;
export type EspressoDrink = (typeof ESPRESSO_DRINKS)[number];

export const INSTANT_MG_PER_G = 30;
export const INSTANT_MG_PER_G_RANGE = [24, 48] as const;
/** Lab-measured cold brew, used only when the bottle's label gives no value. */
export const BOTTLED_COLD_BREW_MG_PER_ML = 1.25;

function baseEstimate(d: ServingDrink): Estimate {
  return d.rangeMg ? withRange(d.mg, d.rangeMg[0], d.rangeMg[1]) : withBand(d.mg, SERVING_DEFAULT_BAND);
}

/**
 * Estimate for `count` servings of a catalog drink. For drinks that scale with volume,
 * pass `volumeMl` (per serving) to scale from the reference serving.
 */
export function estimateServing(id: ServingId, opts: { volumeMl?: number; count?: number } = {}): Estimate {
  const d: ServingDrink = SERVINGS[id];
  const count = opts.count ?? 1;
  const volumeFactor =
    d.scalesWithVolume && d.servingMl && opts.volumeMl != null ? opts.volumeMl / d.servingMl : 1;
  return scaleEstimate(baseEstimate(d), count * volumeFactor);
}

/** Latte, cappuccino, flat white, cortado, americano: n × single espresso. Milk and water add none. */
export function estimateEspressoDrink(shots: number, decaf = false): Estimate {
  return estimateServing(decaf ? 'decafEspresso' : 'espressoSingle', { count: shots });
}

/** Instant coffee by powder weight. */
export function estimateInstantByGrams(grams: number): Estimate {
  const [lo, hi] = INSTANT_MG_PER_G_RANGE;
  return withRange(grams * INSTANT_MG_PER_G, grams * lo, grams * hi);
}

/** Bought cold brew: the label wins; otherwise the lab concentration. */
export function estimateBottledColdBrew(volumeMl: number, labelMg?: number): Estimate {
  if (labelMg != null) return withRange(labelMg, labelMg, labelMg);
  return withBand(volumeMl * BOTTLED_COLD_BREW_MG_PER_ML, SERVING_DEFAULT_BAND);
}
