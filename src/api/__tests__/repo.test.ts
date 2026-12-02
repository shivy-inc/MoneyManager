/**
 * @jest-environment node
 */
import Database from 'better-sqlite3';
import {drizzle} from 'drizzle-orm/better-sqlite3';
import * as schema from '~/db/schema';
import {applyMigrations} from '../../../scripts/nodeAdapters';
import {
  deleteCategory,
  deleteTransaction,
  insertTransaction,
  loadAll,
  restoreTransaction,
  runDueRecurrences,
  saveAccount,
  saveCategory,
  setSetting,
  updateTransaction,
  countCategoryTransactions,
  resetAll,
} from '../repo';

function setup() {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  applyMigrations(sqlite);
  return drizzle(sqlite, {schema});
}
const base = {
  description: null,
  note: null,
  toAccountId: null,
  categoryId: null as number | null,
};

describe('repo', () => {
  it('inserts, updates, deletes and restores a transaction', async () => {
    const db = setup();
    const acc = await saveAccount(db, null, {
      name: 'Cash',
      kind: 'cash',
      openingMinor: 0,
    });
    const cat = await saveCategory(db, null, {
      name: 'Food',
      type: 'expense',
      parentId: null,
      icon: 'food',
      color: '#EE6352',
      monthlyCapMinor: null,
    });
    const id = await insertTransaction(db, {
      ...base,
      type: 'expense',
      amountMinor: 5000,
      accountId: acc,
      categoryId: cat,
      day: '2026-08-10',
      description: '  Lunch ',
    });
    let snap = await loadAll(db);
    expect(snap.transactions[0]).toMatchObject({
      id,
      description: 'Lunch',
      day: '2026-08-10',
      amountMinor: 5000,
    });
    expect(snap.transactions[0].occurredAt.startsWith('2026-08-10T')).toBe(
      true,
    );
    await updateTransaction(db, id, {
      ...base,
      type: 'expense',
      amountMinor: 7000,
      accountId: acc,
      categoryId: cat,
      day: '2026-08-11',
    });
    snap = await loadAll(db);
    expect(snap.transactions[0]).toMatchObject({
      amountMinor: 7000,
      day: '2026-08-11',
    });
    const removed = await deleteTransaction(db, id);
    expect((await loadAll(db)).transactions).toHaveLength(0);
    await restoreTransaction(db, removed!);
    expect((await loadAll(db)).transactions[0].id).toBe(id);
  });

  it('transfers drop the category and keep the destination', async () => {
    const db = setup();
    const a = await saveAccount(db, null, {
      name: 'A',
      kind: 'bank',
      openingMinor: 0,
    });
    const b = await saveAccount(db, null, {
      name: 'B',
      kind: 'cash',
      openingMinor: 0,
    });
    await insertTransaction(db, {
      ...base,
      type: 'transfer',
      amountMinor: 100,
      accountId: a,
      toAccountId: b,
      categoryId: 99,
      day: '2026-08-01',
    });
    const t = (await loadAll(db)).transactions[0];
    expect(t).toMatchObject({
      type: 'transfer',
      categoryId: null,
      toAccountId: b,
    });
  });

  it('deleting a category moves its transactions (and subcategories)', async () => {
    const db = setup();
    const acc = await saveAccount(db, null, {
      name: 'Cash',
      kind: 'cash',
      openingMinor: 0,
    });
    const mk = (name: string, parentId: number | null) =>
      saveCategory(db, null, {
        name,
        type: 'expense',
        parentId,
        icon: null,
        color: null,
        monthlyCapMinor: null,
      });
    const food = await mk('Food', null);
    const sub = await mk('Snacks', food);
    const other = await mk('Other', null);
    await insertTransaction(db, {
      ...base,
      type: 'expense',
      amountMinor: 1,
      accountId: acc,
      categoryId: sub,
      day: '2026-08-01',
    });
    await insertTransaction(db, {
      ...base,
      type: 'expense',
      amountMinor: 2,
      accountId: acc,
      categoryId: food,
      day: '2026-08-02',
    });
    expect(await countCategoryTransactions(db, food)).toBe(2);
    await expect(deleteCategory(db, food, null)).rejects.toThrow();
    await expect(deleteCategory(db, food, sub)).rejects.toThrow();
    await deleteCategory(db, food, other);
    const snap = await loadAll(db);
    expect(snap.categories.map(c => c.name)).toEqual(['Other']);
    expect(snap.transactions.every(t => t.categoryId === other)).toBe(true);
  });

  it('repeat creates a recurrence; due ones are generated once and nextDate advances', async () => {
    const db = setup();
    const acc = await saveAccount(db, null, {
      name: 'Bank',
      kind: 'bank',
      openingMinor: 0,
    });
    const cat = await saveCategory(db, null, {
      name: 'Rent',
      type: 'expense',
      parentId: null,
      icon: null,
      color: null,
      monthlyCapMinor: null,
    });
    await insertTransaction(db, {
      ...base,
      type: 'expense',
      amountMinor: 20000,
      accountId: acc,
      categoryId: cat,
      day: '2026-06-15',
      repeat: {every: 1, endDate: null},
    });
    let snap = await loadAll(db);
    expect(snap.recurrences[0].nextDate).toBe('2026-07-15');
    expect(await runDueRecurrences(db, '2026-08-20')).toBe(2); // Jul 15, Aug 15
    expect(await runDueRecurrences(db, '2026-08-20')).toBe(0); // idempotent
    snap = await loadAll(db);
    expect(snap.transactions).toHaveLength(3);
    expect(snap.recurrences[0].nextDate).toBe('2026-09-15');
    expect(
      snap.transactions.every(t => t.recurrenceId === snap.recurrences[0].id),
    ).toBe(true);
  });

  it('settings upsert and reset', async () => {
    const db = setup();
    await setSetting(db, 'theme', 'dark');
    await setSetting(db, 'theme', 'light');
    expect((await loadAll(db)).settings).toEqual({theme: 'light'});
    await resetAll(db);
    expect((await loadAll(db)).settings).toEqual({});
  });
});
