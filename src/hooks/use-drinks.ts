import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { HOUR_MS } from '@/domain/pharmacokinetics';
import { type LoggedDrink, listDrinksSince } from '@/storage/drinks-repo';

import { useTableQuery } from './use-table-query';

const NO_DRINKS: LoggedDrink[] = [];

/**
 * Drinks from the last `days` days, kept up to date when the drinks table changes.
 * 7 days covers ten half-lives even at the 15 h pregnancy maximum.
 */
export function useRecentDrinks(days = 7): LoggedDrink[] {
  const load = useCallback(
    (db: SQLiteDatabase) => listDrinksSince(db, Date.now() - days * 24 * HOUR_MS),
    [days],
  );
  return useTableQuery('drinks', load, NO_DRINKS);
}

/** Drinks that started at or after `sinceMs`, oldest first, kept up to date. */
export function useDrinksSince(sinceMs: number): LoggedDrink[] {
  const load = useCallback((db: SQLiteDatabase) => listDrinksSince(db, sinceMs), [sinceMs]);
  return useTableQuery('drinks', load, NO_DRINKS);
}
