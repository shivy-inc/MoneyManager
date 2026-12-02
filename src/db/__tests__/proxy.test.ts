/**
 * @jest-environment node
 */
import Database from 'better-sqlite3';
import {eq} from 'drizzle-orm';
import migrations from '../migrations/migrations';
import {createDrizzle, migrateBundled, type RawSqlite} from '../proxy';
import * as schema from '../schema';
import {newAppDb} from '../../../scripts/nodeAdapters';
import {
  AnyDb,
  insertTransaction,
  loadAll,
  saveAccount,
  saveCategory,
} from '~/api/repo';

/** Mimic op-sqlite 19's async execute/executeRaw on top of better-sqlite3. */
function fakeOpSqlite(db: Database.Database): RawSqlite {
  return {
    execute: async (sql, params = []) => {
      const st = db.prepare(sql);
      return st.reader
        ? {rows: st.all(...(params as never[]))}
        : st.run(...(params as never[]));
    },
    executeRaw: async (sql, params = []) => ({
      rawRows: db
        .prepare(sql)
        .raw()
        .all(...(params as never[])) as unknown[][],
    }),
  };
}

describe('sqlite-proxy driver + bundled migrator', () => {
  it('upgrades a database that only has the first migration', async () => {
    const raw = new Database(':memory:');
    const sqlite = fakeOpSqlite(raw);
    const first = {
      ...migrations,
      journal: {
        ...migrations.journal,
        entries: migrations.journal.entries.slice(0, 1),
      },
    };
    expect(await migrateBundled(sqlite, first)).toBe(1);
    expect(await migrateBundled(sqlite, migrations)).toBe(
      migrations.journal.entries.length - 1,
    );
    const names = raw
      .prepare("select name from sqlite_master where type = 'table'")
      .all()
      .map(r => (r as {name: string}).name);
    expect(names).toContain('upi_payees');
  });

  it('migrates once, is idempotent, and runs the repo through Drizzle', async () => {
    const raw = new Database(':memory:');
    const sqlite = fakeOpSqlite(raw);
    expect(await migrateBundled(sqlite, migrations)).toBe(
      migrations.journal.entries.length,
    );
    expect(await migrateBundled(sqlite, migrations)).toBe(0);

    const db = createDrizzle(sqlite) as unknown as AnyDb;
    const acc = await saveAccount(db, null, {
      name: 'Cash',
      kind: 'cash',
      openingMinor: 500,
    });
    const cat = await saveCategory(db, null, {
      name: 'Food',
      type: 'expense',
      parentId: null,
      icon: 'food',
      color: '#EE6352',
      monthlyCapMinor: 1000,
    });
    await insertTransaction(db, {
      type: 'expense',
      amountMinor: 250,
      description: 'Tea',
      note: null,
      categoryId: cat,
      accountId: acc,
      toAccountId: null,
      day: '2026-08-10',
    });
    const snap = await loadAll(db);
    expect(snap.accounts[0]).toMatchObject({
      name: 'Cash',
      openingMinor: 500,
      archived: false,
    });
    expect(snap.categories[0].monthlyCapMinor).toBe(1000);
    expect(snap.transactions[0]).toMatchObject({
      description: 'Tea',
      amountMinor: 250,
      day: '2026-08-10',
    });
    const one = await (db as unknown as ReturnType<typeof createDrizzle>)
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.id, snap.transactions[0].id));
    expect(one).toHaveLength(1);
  });

  it('accepts a database already migrated by the Node seed builder', async () => {
    const seeded = newAppDb(':memory:');
    expect(await migrateBundled(fakeOpSqlite(seeded), migrations)).toBe(0);
  });
});
