import {
  deleteTransaction,
  insertTransaction,
  loadAll,
  restoreTransaction,
  saveAccount,
  saveCategory,
  updateTransaction,
} from '../repo';
import {base, setup} from '~/test-utils/db';

describe('repo: transactions', () => {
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
});
