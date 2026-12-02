import {open, type DB} from '@op-engineering/op-sqlite';
import migrations from './migrations/migrations';
import {createDrizzle, migrateBundled, type RawSqlite} from './proxy';

export const DB_NAME = 'moneymanager.db';

export type Db = ReturnType<typeof createDrizzle>;

let sqliteInstance: DB | null = null;
let instance: Db | null = null;

/** Opens the app DB (singleton) and applies pending migrations. */
export async function openDb(name: string = DB_NAME): Promise<Db> {
  if (instance) {
    return instance;
  }
  const sqlite = open({name});
  sqlite.executeSync('PRAGMA foreign_keys = ON;');
  await migrateBundled(sqlite as unknown as RawSqlite, migrations);
  sqliteInstance = sqlite;
  instance = createDrizzle(sqlite as unknown as RawSqlite);
  return instance;
}

export function getDb(): Db {
  if (!instance) {
    throw new Error('DB not opened; call openDb() first');
  }
  return instance;
}

/** Raw op-sqlite handle (used by the importer for plain SQL). */
export function getSqlite(): DB {
  if (!sqliteInstance) {
    throw new Error('DB not opened; call openDb() first');
  }
  return sqliteInstance;
}
