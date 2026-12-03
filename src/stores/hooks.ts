import {useMemo, useState} from 'react';
import {useData, useDataPick} from './data';
import {useUi, useUiPick} from './ui';
import {
  CatLite,
  TrendBucket,
  TrendMode,
  TxLite,
  carriedForward,
  filterTransactions,
  inMonth,
  inRange,
  todayLocal,
  totals,
  trendSeries,
} from '~/domain';

/** Id → row lookups, built once per reload in the store (not per row). */
export const useCategoryMap = () => useData(s => s.categoryById);
export const useAccountMap = () => useData(s => s.accountById);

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
  const txs = useData(s => s.transactions);
  const month = useUi(s => s.month);
  const start = useData(s => s.appSettings.monthStartDay);
  return useMemo(() => {
    const t = totals(list);
    const carry = carriedForward(txs, month, start);
    return {...t, carry, balance: carry + t.net};
  }, [list, txs, month, start]);
}

export function useFilteredMonth(month?: string): TxLite[] {
  const list = useMonthTransactions(month);
  const {accounts, categories} = useDataPick('accounts', 'categories');
  const {search} = useUiPick('search');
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
  const {transactions, categories, appSettings} = useDataPick(
    'transactions',
    'categories',
    'appSettings',
  );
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
