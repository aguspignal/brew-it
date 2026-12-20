/** On-device SQLite database: schema and migrations (PRAGMA user_version). */
import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'caffeine.db';

/** Each entry migrates from version i to i + 1. Append only; never edit a shipped migration. */
const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE drinks (
    id TEXT PRIMARY KEY NOT NULL,
    started_at INTEGER NOT NULL,      -- epoch ms
    duration_min INTEGER NOT NULL,    -- minutes the drink was consumed over
    mg REAL NOT NULL,
    mg_low REAL NOT NULL,
    mg_high REAL NOT NULL,
    kind TEXT NOT NULL,               -- 'serving' | 'espressoDrink' | 'homeBrew' | 'custom' | ...
    source TEXT NOT NULL,             -- 'brand' | 'custom' | 'default'
    label TEXT,                       -- free-text name for custom drinks
    details TEXT NOT NULL,            -- JSON: inputs used for the estimate
    created_at INTEGER NOT NULL
  );
  CREATE INDEX drinks_started_at ON drinks (started_at);

  CREATE TABLE custom_drinks (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    mg REAL NOT NULL,
    serving_ml REAL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL               -- JSON
  );
  `,
  `
  -- Times the user reset the caffeine level: the body level is 0 from each one on.
  CREATE TABLE level_resets (
    id TEXT PRIMARY KEY NOT NULL,
    reset_at INTEGER NOT NULL         -- epoch ms
  );
  CREATE INDEX level_resets_reset_at ON level_resets (reset_at);
  `,
];

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    const next = version + 1;
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${next}`);
    });
    version = next;
  }
}
