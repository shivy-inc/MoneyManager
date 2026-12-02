import Database from 'better-sqlite3';
import {drizzle} from 'drizzle-orm/better-sqlite3';
import * as schema from '~/db/schema';
import {applyMigrations} from '../../scripts/nodeAdapters';

/** Fresh in-memory app database with all migrations applied. */
export function setup() {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  applyMigrations(sqlite);
  return drizzle(sqlite, {schema});
}
/** Empty optional fields for a TxInput. */
export const base = {
  description: null,
  note: null,
  toAccountId: null,
  categoryId: null as number | null,
};
