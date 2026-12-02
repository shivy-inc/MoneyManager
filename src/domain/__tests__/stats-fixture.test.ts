import {categoryRollup, formatMoney, totals} from '..';
import type {CatLite} from '..';
import {tx} from '~/test-utils/domain';

describe('design fixture: August 2026 (Stats.dc.html)', () => {
  // [name, parent-id, spent, cap] in USD cents; income per Stats Income tab
  const cats: CatLite[] = [
    {
      id: 1,
      name: 'Housing',
      type: 'expense',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: 144000,
    },
    {
      id: 2,
      name: 'Food & Drink',
      type: 'expense',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: 60000,
    },
    {
      id: 3,
      name: 'Transport',
      type: 'expense',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: 28800,
    },
    {
      id: 4,
      name: 'Shopping',
      type: 'expense',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: 24000,
    },
    {
      id: 5,
      name: 'Health',
      type: 'expense',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
    {
      id: 6,
      name: 'Salary',
      type: 'income',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
    {
      id: 7,
      name: 'Freelance',
      type: 'income',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
  ];
  const txs = [
    tx({categoryId: 1, amountMinor: 153620}),
    tx({categoryId: 2, amountMinor: 54830}),
    tx({categoryId: 3, amountMinor: 21240}),
    tx({categoryId: 4, amountMinor: 9646}),
    tx({categoryId: 5, amountMinor: 1820}),
    tx({type: 'income', categoryId: 6, amountMinor: 303000}),
    tx({type: 'income', categoryId: 7, amountMinor: 12000}),
  ];
  it('totals: expense 2,411.56, income 3,150.00, net 738.44', () => {
    expect(totals(txs)).toEqual({
      income: 315000,
      expense: 241156,
      net: 73844,
    });
    expect(formatMoney(241156, {symbol: false})).toBe('2,411.56');
  });
  it('category rows and cap status match the artboard', () => {
    const rows = categoryRollup(txs, cats, 'expense');
    expect(rows.map(r => r.name)).toEqual([
      'Housing',
      'Food & Drink',
      'Transport',
      'Shopping',
      'Health',
    ]);
    const by = Object.fromEntries(rows.map(r => [r.name, r]));
    expect(by.Housing).toMatchObject({status: 'over', leftMinor: -9620});
    expect(by['Food & Drink']).toMatchObject({
      status: 'near',
      leftMinor: 5170,
    });
    expect(by.Transport.status).toBe('under');
    expect(by.Shopping.status).toBe('under');
    expect(by.Health.status).toBe('none');
    expect(Math.round(by.Housing.share * 100)).toBe(64);
    expect(Math.round(categoryRollup(txs, cats, 'income')[0].share * 100)).toBe(
      96,
    );
    // 86% of the optional $2,800 monthly budget
    expect(Math.round((241156 / 280000) * 100)).toBe(86);
  });
});
