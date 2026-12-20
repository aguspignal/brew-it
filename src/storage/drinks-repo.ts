import type { SQLiteDatabase } from 'expo-sqlite';

import type { CaffeineSource, Estimate } from '@/domain/drinks/estimate';
import type { Intake } from '@/domain/pharmacokinetics';

export type DrinkKind = 'serving' | 'espressoDrink' | 'homeBrew' | 'instant' | 'bottledColdBrew' | 'custom';

export type LoggedDrink = {
  id: string;
  startedAt: number;
  durationMin: number;
  estimate: Estimate;
  kind: DrinkKind;
  source: CaffeineSource;
  label: string | null;
  /** Inputs used for the estimate (drink id, grams, method, shots…), for editing later. */
  details: Record<string, unknown>;
  createdAt: number;
};

type DrinkRow = {
  id: string;
  started_at: number;
  duration_min: number;
  mg: number;
  mg_low: number;
  mg_high: number;
  kind: DrinkKind;
  source: CaffeineSource;
  label: string | null;
  details: string;
  created_at: number;
};

const fromRow = (r: DrinkRow): LoggedDrink => ({
  id: r.id,
  startedAt: r.started_at,
  durationMin: r.duration_min,
  estimate: { mg: r.mg, lowMg: r.mg_low, highMg: r.mg_high },
  kind: r.kind,
  source: r.source,
  label: r.label,
  details: JSON.parse(r.details) as Record<string, unknown>,
  createdAt: r.created_at,
});

export const toIntake = (d: LoggedDrink): Intake => ({
  startMs: d.startedAt,
  durationMin: d.durationMin,
  mg: d.estimate.mg,
  loggedMs: d.createdAt,
});

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function insertDrink(
  db: SQLiteDatabase,
  drink: Omit<LoggedDrink, 'id' | 'createdAt'>,
): Promise<LoggedDrink> {
  const full: LoggedDrink = { ...drink, id: newId(), createdAt: Date.now() };
  await writeDrink(db, full);
  return full;
}

/** Puts a deleted drink back with its original id (undo). Does nothing if it still exists. */
export async function restoreDrink(db: SQLiteDatabase, drink: LoggedDrink): Promise<void> {
  await writeDrink(db, drink, 'INSERT OR IGNORE');
}

async function writeDrink(
  db: SQLiteDatabase,
  full: LoggedDrink,
  verb: 'INSERT' | 'INSERT OR IGNORE' = 'INSERT',
): Promise<void> {
  await db.runAsync(
    `${verb} INTO drinks (id, started_at, duration_min, mg, mg_low, mg_high, kind, source, label, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    full.id,
    full.startedAt,
    full.durationMin,
    full.estimate.mg,
    full.estimate.lowMg,
    full.estimate.highMg,
    full.kind,
    full.source,
    full.label,
    JSON.stringify(full.details),
    full.createdAt,
  );
}

export async function deleteDrink(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM drinks WHERE id = ?', id);
}

/** Drinks that started at or after `sinceMs`, oldest first. */
export async function listDrinksSince(db: SQLiteDatabase, sinceMs: number): Promise<LoggedDrink[]> {
  const rows = await db.getAllAsync<DrinkRow>(
    'SELECT * FROM drinks WHERE started_at >= ? ORDER BY started_at ASC',
    sinceMs,
  );
  return rows.map(fromRow);
}
