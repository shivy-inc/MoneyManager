import {
  accountBalances,
  calendarGrid,
  capStatus,
  categoryRollup,
  dueOccurrences,
  filterTransactions,
  formatMoney,
  groupByDay,
  monthPeriod,
  monthlyTrend,
  netWorth,
  parseAmount,
  periodKeyForDay,
  suggestDescriptions,
  totals,
  weekStart,
  weekdayLabels,
  addMonths,
} from '..';
import type {AccountLite, CatLite, TxLite} from '..';

let nextId = 1;
const tx = (p: Partial<TxLite>): TxLite => ({
  id: nextId++,
  type: 'expense',
  amountMinor: 0,
  description: null,
  note: null,
  categoryId: null,
  accountId: 1,
  toAccountId: null,
  day: '2026-08-10',
  ...p,
});

describe('money (en-IN)', () => {
  it('formats with Indian grouping', () => {
    expect(formatMoney(12980000)).toBe('₹1,29,800.00');
    expect(formatMoney(0)).toBe('₹0.00');
    expect(formatMoney(99)).toBe('₹0.99');
    expect(formatMoney(100000000)).toBe('₹10,00,000.00');
    expect(formatMoney(123456789)).toBe('₹12,34,567.89');
  });
  it('handles signs and options', () => {
    expect(formatMoney(-15050)).toBe('−₹150.50');
    expect(formatMoney(15050, {signed: true})).toBe('+₹150.50');
    expect(formatMoney(15000, {symbol: false, trimZeros: true})).toBe('150');
  });
  it('parses input', () => {
    expect(parseAmount('1,299.5')).toBe(129950);
    expect(parseAmount('₹250')).toBe(25000);
    expect(parseAmount('.5')).toBe(50);
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('1.234')).toBeNull();
    expect(parseAmount('')).toBeNull();
  });
});

describe('periods', () => {
  it('month period with start day 1 and 25', () => {
    expect(monthPeriod('2026-02', 1)).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    });
    expect(monthPeriod('2026-08', 25)).toEqual({
      start: '2026-08-25',
      end: '2026-09-24',
    });
    expect(monthPeriod('2026-12', 25)).toEqual({
      start: '2026-12-25',
      end: '2027-01-24',
    });
  });
  it('maps a day to its period key', () => {
    expect(periodKeyForDay('2026-09-10', 25)).toBe('2026-08');
    expect(periodKeyForDay('2026-09-25', 25)).toBe('2026-09');
    expect(periodKeyForDay('2026-01-03', 1)).toBe('2026-01');
  });
  it('week start Sunday vs Monday', () => {
    // 2026-08-12 is a Wednesday
    expect(weekStart('2026-08-12', 0)).toBe('2026-08-09');
    expect(weekStart('2026-08-12', 1)).toBe('2026-08-10');
    expect(weekdayLabels(0)[0]).toBe('Sun');
    expect(weekdayLabels(1)[0]).toBe('Mon');
  });
  it('calendar grid is 6x7 and starts on the week start day', () => {
    const g = calendarGrid('2026-08', 0);
    expect(g).toHaveLength(6);
    expect(g.every(r => r.length === 7)).toBe(true);
    expect(g[0][0].day).toBe('2026-07-26'); // Aug 1 2026 is a Saturday
    expect(g[0][6]).toEqual({day: '2026-08-01', inMonth: true});
    expect(calendarGrid('2026-08', 1)[0][0].day).toBe('2026-07-27');
  });
});

describe('recurrence stepping', () => {
  it('creates nothing when not due', () => {
    expect(dueOccurrences('2026-09-10', 1, '2026-08-31')).toEqual({
      dates: [],
      next: '2026-09-10',
    });
  });
  it('catches up on missed months then advances', () => {
    const r = dueOccurrences('2026-06-15', 1, '2026-08-20');
    expect(r.dates).toEqual(['2026-06-15', '2026-07-15', '2026-08-15']);
    expect(r.next).toBe('2026-09-15');
  });
  it('clamps to month end but keeps the anchor day', () => {
    const r = dueOccurrences('2026-01-31', 1, '2026-04-30');
    expect(r.dates).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ]);
    expect(r.next).toBe('2026-05-31');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });
  it('stops at the end date', () => {
    const r = dueOccurrences('2026-06-15', 1, '2026-12-01', '2026-07-31');
    expect(r.dates).toEqual(['2026-06-15', '2026-07-15']);
    expect(r.next).toBe('2026-08-15');
  });
  it('supports every N months', () => {
    expect(dueOccurrences('2026-01-01', 3, '2026-07-01').dates).toEqual([
      '2026-01-01',
      '2026-04-01',
      '2026-07-01',
    ]);
  });
});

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

describe('balances', () => {
  const accounts: AccountLite[] = [
    {id: 1, name: 'Cash', kind: 'cash', openingMinor: 10000},
    {id: 2, name: 'Bank', kind: 'bank', openingMinor: 0},
  ];
  it('opening + income − expense − transfers out + transfers in', () => {
    const txs = [
      tx({accountId: 2, type: 'income', amountMinor: 100000}),
      tx({accountId: 2, type: 'expense', amountMinor: 25000}),
      tx({
        accountId: 2,
        type: 'transfer',
        toAccountId: 1,
        amountMinor: 30000,
      }),
    ];
    const b = accountBalances(accounts, txs);
    expect(b.get(1)).toBe(40000);
    expect(b.get(2)).toBe(45000);
    expect(netWorth(b)).toBe(85000); // transfers do not change net worth
  });
});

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

import {formatCompact} from '..';
describe('formatCompact', () => {
  it('abbreviates in the Indian system', () => {
    expect(formatCompact(99900)).toBe('999');
    expect(formatCompact(125000)).toBe('1.3k');
    expect(formatCompact(12000000)).toBe('1.2L');
    expect(formatCompact(250000000)).toBe('25L');
    expect(formatCompact(2500000000)).toBe('2.5Cr');
  });
});

import {previousRange, rangeLabel, weekRange, yearRange} from '..';
describe('stats ranges', () => {
  it('weeks follow the week start day and shift by offset', () => {
    expect(weekRange('2026-08-12', 0)).toEqual({
      start: '2026-08-09',
      end: '2026-08-15',
    });
    expect(weekRange('2026-08-12', 1, -1)).toEqual({
      start: '2026-08-03',
      end: '2026-08-09',
    });
  });
  it('years and previous custom range', () => {
    expect(yearRange('2026-08-12', -1)).toEqual({
      start: '2025-01-01',
      end: '2025-12-31',
    });
    expect(previousRange({start: '2026-08-10', end: '2026-08-16'})).toEqual({
      start: '2026-08-03',
      end: '2026-08-09',
    });
  });
  it('labels', () => {
    expect(rangeLabel({start: '2026-08-09', end: '2026-08-15'}, 'week')).toBe(
      '9 Aug – 15 Aug 2026',
    );
    expect(rangeLabel({start: '2026-01-01', end: '2026-12-31'}, 'year')).toBe(
      '2026',
    );
  });
});

import {trendSeries} from '..';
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
