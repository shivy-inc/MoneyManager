import {
  capStatus,
  carriedForward,
  categoryRollup,
  groupByDay,
  monthlyTrend,
  totals,
} from '..';
import type {CatLite} from '..';
import {trendSeries} from '..';
import {tx} from '~/test-utils/domain';

describe('stats', () => {
  it('cap status thresholds', () => {
    expect(capStatus(8499, 10000)).toBe('under');
    expect(capStatus(8500, 10000)).toBe('near');
    expect(capStatus(10000, 10000)).toBe('near');
    expect(capStatus(10001, 10000)).toBe('over');
    expect(capStatus(5000, null)).toBe('none');
  });

  const cats: CatLite[] = [
    {
      id: 1,
      name: 'Food',
      type: 'expense',
      parentId: null,
      color: '#EE6352',
      icon: 'food',
      monthlyCapMinor: 60000,
    },
    {
      id: 2,
      name: 'Groceries',
      type: 'expense',
      parentId: 1,
      color: '#EE6352',
      icon: 'food',
      monthlyCapMinor: null,
    },
    {
      id: 3,
      name: 'Eating out',
      type: 'expense',
      parentId: 1,
      color: '#EE6352',
      icon: 'food',
      monthlyCapMinor: null,
    },
    {
      id: 4,
      name: 'Salary',
      type: 'income',
      parentId: null,
      color: '#3A72D4',
      icon: 'brief',
      monthlyCapMinor: null,
    },
  ];
  it('rolls subcategories up to the parent and excludes transfers', () => {
    const txs = [
      tx({categoryId: 2, amountMinor: 30000}),
      tx({categoryId: 3, amountMinor: 20000}),
      tx({categoryId: 1, amountMinor: 1000}),
      tx({type: 'transfer', amountMinor: 999999, toAccountId: 2}),
      tx({type: 'income', categoryId: 4, amountMinor: 500000}),
    ];
    expect(totals(txs)).toEqual({
      income: 500000,
      expense: 51000,
      net: 449000,
    });
    const rows = categoryRollup(txs, cats, 'expense');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      categoryId: 1,
      totalMinor: 51000,
      count: 3,
      status: 'near',
      leftMinor: 9000,
    });
    expect(rows[0].children.map(c => c.name)).toEqual([
      'Groceries',
      'Eating out',
      'Food',
    ]);
    expect(
      monthlyTrend(txs, cats, 1, '2026-08', 3).map(m => m.totalMinor),
    ).toEqual([0, 0, 51000]);
  });

  it('groups by day newest first with day totals', () => {
    const g = groupByDay([
      tx({day: '2026-08-01', amountMinor: 100}),
      tx({day: '2026-08-03', type: 'income', amountMinor: 500}),
      tx({day: '2026-08-03', amountMinor: 200}),
    ]);
    expect(g.map(x => x.day)).toEqual(['2026-08-03', '2026-08-01']);
    expect(g[0]).toMatchObject({income: 500, expense: 200});
  });
});

describe('trendSeries', () => {
  const cats: CatLite[] = [
    {
      id: 1,
      name: 'Bangalore',
      type: 'expense',
      parentId: null,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
    {
      id: 2,
      name: 'Rent',
      type: 'expense',
      parentId: 1,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
    {
      id: 3,
      name: 'Water',
      type: 'expense',
      parentId: 1,
      color: null,
      icon: null,
      monthlyCapMinor: null,
    },
  ];
  const txs = [
    tx({categoryId: 2, amountMinor: 1000, day: '2026-08-04'}),
    tx({categoryId: 3, amountMinor: 200, day: '2026-08-05'}),
    tx({categoryId: 3, amountMinor: 300, day: '2025-03-01'}),
  ];
  it('months roll up subcategories; exact does not', () => {
    const m = trendSeries(txs, cats, 1, false, 'month', '2026-08-20', 12);
    expect(m).toHaveLength(12);
    expect(m[11]).toMatchObject({label: 'Aug', totalMinor: 1200});
    expect(
      trendSeries(txs, cats, 3, true, 'month', '2026-08-20', 12)[11].totalMinor,
    ).toBe(200);
  });
  it('weeks and years bucket correctly', () => {
    const w = trendSeries(txs, cats, 1, false, 'week', '2026-08-06', 4, 0);
    expect(w[3].range).toEqual({start: '2026-08-02', end: '2026-08-08'});
    expect(w[3].totalMinor).toBe(1200);
    const y = trendSeries(txs, cats, 1, false, 'year', '2026-08-06', 2);
    expect(y.map(b => [b.label, b.totalMinor])).toEqual([
      ['2025', 300],
      ['2026', 1200],
    ]);
  });
});

describe('carriedForward', () => {
  const list = [
    tx({type: 'income', amountMinor: 1000, day: '2026-01-10'}),
    tx({type: 'expense', amountMinor: 400, day: '2026-01-20'}),
    tx({type: 'expense', amountMinor: 100, day: '2026-02-05'}),
  ];
  it('sums net of everything before the period', () => {
    expect(carriedForward(list, '2026-01')).toBe(0);
    expect(carriedForward(list, '2026-02')).toBe(600);
    expect(carriedForward(list, '2026-03')).toBe(500);
  });
  it('honours the month start day', () => {
    expect(carriedForward(list, '2026-01', 15)).toBe(1000);
  });
});
