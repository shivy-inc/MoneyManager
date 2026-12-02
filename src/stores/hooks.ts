import {useMemo} from 'react';
import {useData} from './data';
import {useUi} from './ui';
import {CatLite, TxLite, filterTransactions, inMonth, totals} from '~/domain';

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
