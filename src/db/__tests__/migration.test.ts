/**
 * @jest-environment node
 */
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import {drizzle} from 'drizzle-orm/better-sqlite3';
import {migrate} from 'drizzle-orm/better-sqlite3/migrator';
import {eq} from 'drizzle-orm';
import * as schema from '../schema';
import bundled from '../migrations/migrations';

const migrationsFolder = path.join(__dirname, '..', 'migrations');

function setup() {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle(sqlite, {schema});
  migrate(db, {migrationsFolder});
  return {sqlite, db};
}

describe('db migrations', () => {
  it('bundled migrations.ts matches the generated SQL files', () => {
    for (const e of bundled.journal.entries) {
      const sqlText = fs.readFileSync(
        path.join(migrationsFolder, `${e.tag}.sql`),
        'utf8',
      );
      const key = `m${String(e.idx).padStart(4, '0')}`;
      expect(bundled.migrations[key]).toBe(sqlText);
    }
  });

  it('creates all tables and indexes', () => {
    const {sqlite} = setup();
    const names = (
      sqlite
        .prepare(
          "select name from sqlite_master where type in ('table','index')",
        )
        .all() as {name: string}[]
    ).map(r => r.name);
    for (const n of [
      'accounts',
      'categories',
      'transactions',
      'recurrences',
      'settings',
      'transactions_day_idx',
      'transactions_category_day_idx',
      'transactions_account_idx',
      'transactions_source_uid_unique',
    ]) {
      expect(names).toContain(n);
    }
    sqlite.close();
  });

  it('round-trips rows and enforces unique sourceUid', () => {
    const {sqlite, db} = setup();
    const [acc] = db
      .insert(schema.accounts)
      .values({name: 'Cash', kind: 'cash'})
      .returning()
      .all();
    const [cat] = db
      .insert(schema.categories)
      .values({name: 'Food', type: 'expense', monthlyCapMinor: 500000})
      .returning()
      .all();
    const tx = {
      type: 'expense' as const,
      amountMinor: 12345,
      categoryId: cat.id,
      accountId: acc.id,
      occurredAt: '2026-08-31T10:00:00+05:30',
      day: '2026-08-31',
      sourceUid: 'abc',
    };
    db.insert(schema.transactions).values(tx).run();
    const rows = db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.sourceUid, 'abc'))
      .all();
    expect(rows).toHaveLength(1);
    expect(rows[0].amountMinor).toBe(12345);
    expect(rows[0].createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(() => db.insert(schema.transactions).values(tx).run()).toThrow();
    db.insert(schema.settings).values({key: 'currency', value: 'INR'}).run();
    expect(db.select().from(schema.settings).all()).toEqual([
      {key: 'currency', value: 'INR'},
    ]);
    sqlite.close();
  });
});
