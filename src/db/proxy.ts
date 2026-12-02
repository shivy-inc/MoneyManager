import {drizzle} from 'drizzle-orm/sqlite-proxy';
import * as schema from './schema';

/**
 * drizzle-orm's built-in op-sqlite driver targets an older op-sqlite API (`executeAsync`,
 * `rows._array`), so we drive Drizzle through its sqlite-proxy adapter instead and talk to
 * op-sqlite's current `execute` / `executeRaw`.
 */
export interface RawSqlite {
  execute(sql: string, params?: unknown[]): Promise<unknown>;
  executeRaw(sql: string, params?: unknown[]): Promise<{rawRows?: unknown[][]}>;
}

export function createDrizzle(sqlite: RawSqlite) {
  return drizzle(
    async (sql, params, method) => {
      if (method === 'run') {
        await sqlite.execute(sql, params);
        return {rows: []};
      }
      const res = await sqlite.executeRaw(sql, params);
      const rows = res.rawRows ?? [];
      return {rows: method === 'get' ? rows[0] ?? [] : rows};
    },
    {schema},
  );
}

export interface BundledMigrations {
  journal: {entries: {idx: number; when: number; tag: string}[]};
  migrations: Record<string, string>;
}

/**
 * Apply bundled migrations, recorded in the same `__drizzle_migrations` table the Node
 * seed builder (drizzle's better-sqlite3 migrator) writes, so seed DBs are accepted as-is.
 */
export async function migrateBundled(
  sqlite: RawSqlite,
  bundle: BundledMigrations,
): Promise<number> {
  await sqlite.execute(
    'CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric)',
  );
  const last = await sqlite.executeRaw(
    'SELECT created_at FROM "__drizzle_migrations" ORDER BY created_at DESC LIMIT 1',
  );
  const lastMillis = last.rawRows?.[0]?.[0];
  const applied =
    lastMillis === undefined || lastMillis === null ? -1 : Number(lastMillis);
  let count = 0;
  for (const entry of bundle.journal.entries) {
    if (entry.when <= applied) {
      continue;
    }
    const sqlText = bundle.migrations[`m${String(entry.idx).padStart(4, '0')}`];
    if (!sqlText) {
      throw new Error(`Missing migration: ${entry.tag}`);
    }
    await sqlite.execute('BEGIN');
    try {
      for (const stmt of sqlText.split('--> statement-breakpoint')) {
        if (stmt.trim()) {
          await sqlite.execute(stmt);
        }
      }
      await sqlite.execute(
        'INSERT INTO "__drizzle_migrations" ("hash", "created_at") VALUES (?, ?)',
        ['', entry.when],
      );
      await sqlite.execute('COMMIT');
      count++;
    } catch (e) {
      await sqlite.execute('ROLLBACK');
      throw e;
    }
  }
  return count;
}
