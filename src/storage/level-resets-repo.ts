import type { SQLiteDatabase } from 'expo-sqlite';

import { newId } from './drinks-repo';

/** Records that the caffeine level is 0 at `atMs`. Drinks stay in the log. */
export async function insertLevelReset(db: SQLiteDatabase, atMs: number): Promise<void> {
  await db.runAsync('INSERT INTO level_resets (id, reset_at) VALUES (?, ?)', newId(), atMs);
}

/** Reset times (epoch ms) at or after `sinceMs`, oldest first. */
export async function listLevelResetsSince(db: SQLiteDatabase, sinceMs: number): Promise<number[]> {
  const rows = await db.getAllAsync<{ reset_at: number }>(
    'SELECT reset_at FROM level_resets WHERE reset_at >= ? ORDER BY reset_at ASC',
    sinceMs,
  );
  return rows.map((r) => r.reset_at);
}

/** The most recent reset time, or null if the level was never reset. */
export async function getLatestLevelReset(db: SQLiteDatabase): Promise<number | null> {
  const row = await db.getFirstAsync<{ at: number | null }>('SELECT MAX(reset_at) AS at FROM level_resets');
  return row?.at ?? null;
}
