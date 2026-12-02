import {filterTransactions, suggestDescriptions} from '..';
import type {AccountLite, CatLite} from '..';
import {tx} from '~/test-utils/domain';

describe('search', () => {
  const cats: CatLite[] = [
    {
      id: 1,
      name: 'Food',
      type: 'expense',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
    {
      id: 2,
      name: 'Coffee',
      type: 'expense',
      parentId: 1,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
    {
      id: 3,
      name: 'Fuel',
      type: 'expense',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
  ];
  const accounts: AccountLite[] = [
    {id: 1, name: 'Cash', kind: 'cash', openingMinor: 0},
  ];
  const txs = [
    tx({description: 'Blue Bottle Coffee', categoryId: 2, amountMinor: 680}),
    tx({description: 'Petrol', categoryId: 3, amountMinor: 50000}),
    tx({description: 'Blue Bottle Coffee', categoryId: 2, amountMinor: 700}),
  ];
  it('matches text and category chips (sub rolls up to parent)', () => {
    expect(
      filterTransactions(txs, cats, accounts, {query: 'coffee'}),
    ).toHaveLength(2);
    expect(
      filterTransactions(txs, cats, accounts, {categoryIds: [1]}),
    ).toHaveLength(2);
    expect(
      filterTransactions(txs, cats, accounts, {query: '500.00'}),
    ).toHaveLength(1);
  });
  it('suggests descriptions by frequency', () => {
    expect(suggestDescriptions(txs, 'blue')).toEqual(['Blue Bottle Coffee']);
    expect(suggestDescriptions(txs, '')).toEqual([]);
  });
});
