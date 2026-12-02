import {useMemo, useState} from 'react';
import {useData} from './data';
import {useUi} from './ui';
import {
  CatLite,
  TrendBucket,
  TrendMode,
  TxLite,
  filterTransactions,
  inMonth,
  inRange,
  todayLocal,
  totals,
  trendSeries,
} from '~/domain';

/** Category lookup helpers shared by screens. */
export function useCategoryMap() {
  const categories = useData(s => s.categories);
  return useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);
}
export function useAccountMap() {
  const accounts = useData(s => s.accounts);
  return useMemo(() => new Map(accounts.map(a => [a.id, a])), [accounts]);
}

/** Transactions of the selected month (period honours month start day). */
export function useMonthTransactions(monthOverride?: string): TxLite[] {
  const txs = useData(s => s.transactions);
  const storeMonth = useUi(s => s.month);
  const month = monthOverride ?? storeMonth;
  const start = useData(s => s.appSettings.monthStartDay);
  return useMemo(() => inMonth(txs, month, start), [txs, month, start]);
}

export function useMonthTotals() {
  const list = useMonthTransactions();
  return useMemo(() => totals(list), [list]);
}

export function useFilteredMonth(month?: string): TxLite[] {
  const list = useMonthTransactions(month);
  const {accounts, categories} = useData();
  const {search} = useUi();
  return useMemo(
    () =>
      filterTransactions(list, categories as CatLite[], accounts, {
        query: search,
      }),
    [list, categories, accounts, search],
  );
}

/** Trend state shared by the category and subcategory screens. */
export function useTrend(
  categoryId: number,
  exact: boolean,
  initialDay: string,
  initialMode: TrendMode,
) {
  const {transactions, categories, appSettings} = useData();
  const [mode, setMode] = useState<TrendMode>(initialMode);
  const [day, setDay] = useState(initialDay); // a day inside the selected bucket
  const n = mode === 'year' ? 6 : 12;
  const buckets: TrendBucket[] = useMemo(
    () =>
      trendSeries(
        transactions,
        categories as CatLite[],
        categoryId,
        exact,
        mode,
        todayLocal(),
        n,
        appSettings.weekStartDay,
        appSettings.monthStartDay,
      ),
    [transactions, categories, categoryId, exact, mode, n, appSettings],
  );
  const selected =
    buckets.find(b => inRange(day, b.range)) ?? buckets[buckets.length - 1];
  return {
    mode,
    setMode,
    buckets,
    selected,
    select: (key: string) => {
      const b = buckets.find(x => x.month === key);
      if (b) {
        setDay(b.range.start);
      }
    },
  };
}
