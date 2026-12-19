/** A caffeine estimate with its uncertainty band. */
export type Estimate = {
  mg: number;
  lowMg: number;
  highMg: number;
};

/** Where a drink's caffeine value comes from, highest priority first (data.md §3). */
export type CaffeineSource = 'brand' | 'custom' | 'default';

export const SOURCE_PRIORITY: readonly CaffeineSource[] = ['brand', 'custom', 'default'];

/** Picks the value from the highest-priority source that has one. */
export function pickByPriority<T>(values: Partial<Record<CaffeineSource, T>>): T | undefined {
  for (const source of SOURCE_PRIORITY) {
    const v = values[source];
    if (v !== undefined) return v;
  }
  return undefined;
}

/** Symmetric relative band, e.g. 0.25 for ±25%. */
export function withBand(mg: number, relative: number): Estimate {
  return { mg, lowMg: mg * (1 - relative), highMg: mg * (1 + relative) };
}

/** Explicit range, e.g. a published min–max. */
export function withRange(mg: number, lowMg: number, highMg: number): Estimate {
  return { mg, lowMg, highMg };
}

export function scaleEstimate(e: Estimate, factor: number): Estimate {
  return { mg: e.mg * factor, lowMg: e.lowMg * factor, highMg: e.highMg * factor };
}
