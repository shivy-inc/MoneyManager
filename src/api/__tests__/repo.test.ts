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
  saveRecurrence,
  archiveAccount,
  countAccountUsage,
  deleteAccount,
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
  it('stores a sub-currency entry with its original amount, and clears it when re-saved in main', async () => {
    const db = setup();
    const acc = await saveAccount(db, null, {
      name: 'Cash',
      kind: 'cash',
      openingMinor: 0,
    });
    const id = await insertTransaction(db, {
      ...base,
      type: 'transfer',
      toAccountId: acc,
      amountMinor: 83500,
      foreign: {currency: 'USD', amountMinor: 1000},
      accountId: acc,
      day: '2026-08-10',
    });
    expect((await loadAll(db)).transactions[0]).toMatchObject({
      id,
      amountMinor: 83500,
      currency: 'USD',
      foreignAmountMinor: 1000,
    });
    await updateTransaction(db, id, {
      ...base,
      type: 'transfer',
      toAccountId: acc,
      amountMinor: 90000,
      accountId: acc,
      day: '2026-08-10',
    });
    expect((await loadAll(db)).transactions[0]).toMatchObject({
      amountMinor: 90000,
      currency: null,
      foreignAmountMinor: null,
    });
  });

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

  it('saveRecurrence creates and edits a repeat directly', async () => {
    const db = setup();
    const acc = await saveAccount(db, null, {
      name: 'Bank',
      kind: 'bank',
      openingMinor: 0,
    });
    const acc2 = await saveAccount(db, null, {
      name: 'Cash',
      kind: 'cash',
      openingMinor: 0,
    });
    const cat = await saveCategory(db, null, {
      name: 'Salary',
      type: 'income',
      parentId: null,
      icon: null,
      color: null,
      monthlyCapMinor: null,
    });
    await saveRecurrence(db, null, {
      type: 'income',
      amountMinor: 100000,
      description: '  Salary ',
      categoryId: cat,
      accountId: acc,
      toAccountId: acc2,
      every: 1,
      nextDate: '2026-09-01',
    });
    let snap = await loadAll(db);
    expect(snap.recurrences).toHaveLength(1);
    expect(snap.recurrences[0]).toMatchObject({
      description: 'Salary',
      toAccountId: null,
      nextDate: '2026-09-01',
    });
    await saveRecurrence(db, snap.recurrences[0].id, {
      type: 'transfer',
      amountMinor: 5000,
      description: '',
      categoryId: cat,
      accountId: acc,
      toAccountId: acc2,
      every: 3,
      nextDate: '2026-10-01',
    });
    snap = await loadAll(db);
    expect(snap.recurrences).toHaveLength(1);
    expect(snap.recurrences[0]).toMatchObject({
      type: 'transfer',
      amountMinor: 5000,
      description: null,
      categoryId: null,
      toAccountId: acc2,
      every: 3,
    });
    expect(await runDueRecurrences(db, '2026-10-05')).toBe(1);
  });

  it('accounts: unused ones delete, used ones refuse and can be archived', async () => {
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
    const c = await saveAccount(db, null, {
      name: 'C',
      kind: 'card',
      openingMinor: 0,
    });
    await insertTransaction(db, {
      ...base,
      type: 'transfer',
      amountMinor: 100,
      accountId: a,
      toAccountId: b,
      day: '2026-08-01',
    });
    expect(await countAccountUsage(db, b)).toEqual({
      transactions: 1,
      repeats: 0,
    });
    await expect(deleteAccount(db, b)).rejects.toThrow('in use');
    await deleteAccount(db, c);
    await archiveAccount(db, b);
    const snap = await loadAll(db);
    expect(snap.accounts.map(x => [x.name, x.archived])).toEqual([
      ['A', false],
      ['B', true],
    ]);
    expect(snap.transactions).toHaveLength(1);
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
