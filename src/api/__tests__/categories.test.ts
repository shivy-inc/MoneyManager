import {
  deleteCategory,
  insertTransaction,
  loadAll,
  saveAccount,
  saveCategory,
  countCategoryTransactions,
} from '../repo';
import {base, setup} from '~/test-utils/db';

describe('repo: categories', () => {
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
});
