/**
 * One-compartment model with first-order absorption from the gut (data.md §2).
 *
 *   ke       = ln(2) / halfLife
 *   dGut/dt  = intakeRate − ka · Gut
 *   dBody/dt = ka · Gut − ke · Body
 *
 * Each drink feeds the gut at a constant rate over its logged duration.
 * Stepped in 1-minute steps using the exact solution of the linear system for a
 * constant input over each step, so the step size adds no numerical error.
 *
 * A level reset (data.md §2 Level reset) empties gut and body at its minute for the drinks
 * logged before it; whatever is swallowed from then on counts again, and so does every drink
 * logged after the reset, whenever it started.
 */

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;

export const PK_DEFAULTS = {
  /** Absorption rate constant, per hour. Gives a peak at ~40 min. */
  kaPerHour: 6,
  /** Fraction of the dose that reaches the body. */
  absorbedFraction: 0.99,
  /** Drinks older than this many half-lives before the window are ignored (<0.1% left). */
  ignoreAfterHalfLives: 10,
} as const;

export type Intake = {
  /** Start of drinking, epoch ms. */
  startMs: number;
  /** How long the drink was consumed over, in minutes. 0 = all at once. */
  durationMin: number;
  /** Caffeine in the drink, mg. */
  mg: number;
  /**
   * When the drink was logged, epoch ms. A level reset applies only to drinks logged before it.
   * Omitted: the drink counts as logged before every reset.
   */
  loggedMs?: number;
};

export type PkParams = {
  halfLifeHours: number;
  kaPerHour?: number;
  absorbedFraction?: number;
};

export type BodySeries = {
  /** Epoch ms of the first sample, aligned to a whole minute. */
  startMs: number;
  /** Ms between samples (always one minute). */
  stepMs: number;
  /** Caffeine in body (mg) at startMs + i · stepMs. */
  bodyMg: Float64Array;
};

const floorToMinute = (ms: number) => Math.floor(ms / MINUTE_MS) * MINUTE_MS;

/** Amount (mg) of a sipped intake (duration > 0) that is swallowed within [a, b). */
function infusedAmountIn(intake: Intake, a: number, b: number, absorbedFraction: number): number {
  const durMs = intake.durationMin * MINUTE_MS;
  if (durMs <= 0) return 0;
  const end = intake.startMs + durMs;
  const overlap = Math.min(b, end) - Math.max(a, intake.startMs);
  return overlap > 0 ? (intake.mg * absorbedFraction * overlap) / durMs : 0;
}

/** Amount (mg) of instant intakes (duration 0) swallowed within [a, b): enters the gut at a. */
function bolusAmountIn(intake: Intake, a: number, b: number, absorbedFraction: number): number {
  if (intake.durationMin > 0) return 0;
  return intake.startMs >= a && intake.startMs < b ? intake.mg * absorbedFraction : 0;
}

/**
 * Simulates caffeine in the body from `fromMs` to `toMs` (inclusive), one sample per minute.
 * Intakes before `fromMs` are simulated too, so their leftovers are included.
 * At each time in `resetsMs` the drinks logged before it drop to 0; drinks logged after it
 * are not affected (so the sample at a reset minute is 0 only if every drink was logged before it).
 */
export function simulateBody(
  intakes: readonly Intake[],
  params: PkParams,
  fromMs: number,
  toMs: number,
  resetsMs: readonly number[] = [],
): BodySeries {
  const ka = params.kaPerHour ?? PK_DEFAULTS.kaPerHour;
  const fraction = params.absorbedFraction ?? PK_DEFAULTS.absorbedFraction;
  if (!(params.halfLifeHours > 0)) throw new Error('halfLifeHours must be > 0');
  const ke = Math.LN2 / params.halfLifeHours;
  if (Math.abs(ka - ke) < 1e-9) throw new Error('ka and ke must differ');

  const outStart = floorToMinute(fromMs);
  const outEnd = floorToMinute(toMs);
  const sampleCount = Math.max(0, Math.round((outEnd - outStart) / MINUTE_MS)) + 1;
  const bodyMg = new Float64Array(sampleCount);

  // The model is linear, so drinks can be simulated in groups and added up. Each group holds the
  // drinks that the same resets apply to: those made after the drinks were logged.
  const resets = [...resetsMs].sort((a, b) => a - b);
  const groups = new Map<number, Intake[]>();
  for (const intake of intakes) {
    const { loggedMs } = intake;
    const firstReset = loggedMs === undefined ? 0 : resets.filter((r) => r <= loggedMs).length;
    const group = groups.get(firstReset);
    if (group) group.push(intake);
    else groups.set(firstReset, [intake]);
  }
  const step = stepConstants(ka, ke);
  for (const [firstReset, group] of groups) {
    addGroup(bodyMg, group, resets.slice(firstReset), {
      outStart,
      outEnd,
      fraction,
      halfLifeHours: params.halfLifeHours,
      step,
    });
  }

  return { startMs: outStart, stepMs: MINUTE_MS, bodyMg };
}

type StepConstants = { eA: number; eE: number; gutToBody: number; inputToBody: number; inputToGut: number };

/** Per-step constants for 1-minute steps (dt in hours). */
function stepConstants(ka: number, ke: number): StepConstants {
  const dt = 1 / 60;
  const eA = Math.exp(-ka * dt);
  const eE = Math.exp(-ke * dt);
  return {
    eA,
    eE,
    gutToBody: (ka / (ka - ke)) * (eE - eA),
    // Body gained over one step from a constant input of 1 mg/h starting with an empty gut.
    inputToBody: (1 - eE) / ke + (eA - eE) / (ka - ke),
    inputToGut: (1 - eA) / ka,
  };
}

/** Simulates `intakes` with every reset in `resetsMs` applied, adding the result to `bodyMg`. */
function addGroup(
  bodyMg: Float64Array,
  intakes: readonly Intake[],
  resetsMs: readonly number[],
  ctx: { outStart: number; outEnd: number; fraction: number; halfLifeHours: number; step: StepConstants },
): void {
  const { outStart, outEnd, fraction, step } = ctx;
  const resetMinutes = new Set(resetsMs.map(floorToMinute));
  // Nothing swallowed before the last reset at or before the window is left inside it.
  const lastResetBeforeWindow = Math.max(-Infinity, ...[...resetMinutes].filter((r) => r <= outStart));
  const ignoreBefore = Math.max(
    outStart - PK_DEFAULTS.ignoreAfterHalfLives * ctx.halfLifeHours * HOUR_MS,
    lastResetBeforeWindow,
  );
  const relevant = intakes.filter(
    (i) => i.mg > 0 && i.startMs + i.durationMin * MINUTE_MS >= ignoreBefore && i.startMs <= outEnd,
  );
  if (relevant.length === 0) return;

  const simStart = Math.min(outStart, ...relevant.map((i) => floorToMinute(i.startMs)));
  const dt = 1 / 60;
  let gut = 0;
  let body = 0;
  for (let t = simStart; t <= outEnd; t += MINUTE_MS) {
    if (resetMinutes.has(t)) {
      gut = 0;
      body = 0;
    }
    if (t >= outStart) bodyMg[(t - outStart) / MINUTE_MS] += body;
    if (t === outEnd) break;

    let infused = 0;
    for (const intake of relevant) {
      gut += bolusAmountIn(intake, t, t + MINUTE_MS, fraction);
      infused += infusedAmountIn(intake, t, t + MINUTE_MS, fraction);
    }
    const rate = infused / dt; // mg/h, constant over this step

    const nextGut = gut * step.eA + rate * step.inputToGut;
    body = body * step.eE + gut * step.gutToBody + rate * step.inputToBody;
    gut = nextGut;
  }
}

/** Caffeine in body at `ms` (nearest earlier minute), or undefined if outside the series. */
export function bodyAt(series: BodySeries, ms: number): number | undefined {
  const i = Math.floor((ms - series.startMs) / series.stepMs);
  return i >= 0 && i < series.bodyMg.length ? series.bodyMg[i] : undefined;
}

/**
 * First time at or after `afterMs` from which the level stays below `thresholdMg` until the end
 * of the series. Returns `afterMs` (floored to the minute) if it is already below and stays there,
 * and undefined if it is not below by the end of the series.
 */
export function timeBelowThreshold(
  series: BodySeries,
  thresholdMg: number,
  afterMs: number,
): number | undefined {
  const first = Math.max(0, Math.floor((afterMs - series.startMs) / series.stepMs));
  const values = series.bodyMg;
  if (first >= values.length || values[values.length - 1] >= thresholdMg) return undefined;
  let i = values.length - 1;
  while (i > first && values[i - 1] < thresholdMg) i--;
  return series.startMs + i * series.stepMs;
}
