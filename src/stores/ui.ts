import {create} from 'zustand';
import {useShallow} from 'zustand/react/shallow';
import {pick} from './reuse';
import {monthKey, todayLocal} from '~/domain';

interface UiState {
  month: string; // YYYY-MM period label
  view: 'list' | 'calendar';
  search: string;
  searchOpen: boolean;
  summaryOpen: boolean; // Daily summary cards, collapsed by default
  setMonth: (m: string) => void;
  setView: (v: 'list' | 'calendar') => void;
  setSearch: (q: string) => void;
  setSearchOpen: (o: boolean) => void;
  setSummaryOpen: (o: boolean) => void;
}

export const useUi = create<UiState>(set => ({
  month: monthKey(todayLocal()),
  view: 'list',
  search: '',
  searchOpen: false,
  summaryOpen: false,
  setSummaryOpen: summaryOpen => set({summaryOpen}),
  setMonth: month => set({month}),
  setView: view => set({view}),
  setSearch: search => set({search}),
  setSearchOpen: searchOpen =>
    set(s => ({searchOpen, search: searchOpen ? s.search : ''})),
}));

/** Subscribe to a few UI fields; see useDataPick. */
export function useUiPick<K extends keyof UiState>(
  ...keys: K[]
): Pick<UiState, K> {
  return useUi(useShallow(s => pick(s, keys)));
}
