import {
  insertTransaction,
  loadAll,
  runDueRecurrences,
  saveRecurrence,
  saveAccount,
  saveCategory,
} from '../repo';
import {base, setup} from '~/test-utils/db';

describe('repo: recurrences', () => {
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
});
