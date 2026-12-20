import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { HOUR_MS } from '@/domain/pharmacokinetics';
import { getLatestLevelReset, listLevelResetsSince } from '@/storage/level-resets-repo';

import { useTableQuery } from './use-table-query';

const TABLE = 'level_resets';
const NO_RESETS: number[] = [];

/** Level reset times from the last `days` days, oldest first. Same window as useRecentDrinks. */
export function useRecentLevelResets(days = 7): number[] {
  const load = useCallback(
    (db: SQLiteDatabase) => listLevelResetsSince(db, Date.now() - days * 24 * HOUR_MS),
    [days],
  );
  return useTableQuery(TABLE, load, NO_RESETS);
}

/** The most recent level reset, or null. */
export function useLatestLevelReset(): number | null {
  return useTableQuery(TABLE, getLatestLevelReset, null);
}
