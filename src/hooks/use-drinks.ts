import { addDatabaseChangeListener, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { HOUR_MS } from '@/domain/pharmacokinetics';
import { type LoggedDrink, listDrinksSince } from '@/storage/drinks-repo';

/**
 * Drinks from the last `days` days, kept up to date when the drinks table changes.
 * 7 days covers ten half-lives even at the 15 h pregnancy maximum.
 */
export function useRecentDrinks(days = 7): LoggedDrink[] {
  const db = useSQLiteContext();
  const [drinks, setDrinks] = useState<LoggedDrink[]>([]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      listDrinksSince(db, Date.now() - days * 24 * HOUR_MS).then((d) => alive && setDrinks(d));
    load();
    const sub = addDatabaseChangeListener((e) => {
      if (e.tableName === 'drinks') load();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, [db, days]);

  return drinks;
}
