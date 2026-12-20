import { addDatabaseChangeListener, type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

/**
 * Runs `load` and runs it again whenever `table` changes. `load` must be stable
 * (module-level or memoized), or the query reruns on every render.
 */
export function useTableQuery<T>(table: string, load: (db: SQLiteDatabase) => Promise<T>, initial: T): T {
  const db = useSQLiteContext();
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    let alive = true;
    let latest = 0;
    const run = () => {
      const request = ++latest;
      // Only the newest query may set the value, so a slow older one cannot overwrite it.
      load(db).then((v) => alive && request === latest && setValue(v));
    };
    run();
    const sub = addDatabaseChangeListener((e) => {
      if (e.tableName === table) run();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, [db, table, load]);

  return value;
}
