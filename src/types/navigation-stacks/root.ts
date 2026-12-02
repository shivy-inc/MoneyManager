import type {NavigatorScreenParams} from '@react-navigation/native';

export type DailyStackParams = {
  Daily: undefined;
  AllTransactions: undefined;
};
export type StatsStackParams = {
  Stats: undefined;
  StatsCategory: {
    categoryId: number;
    month?: string;
    mode?: 'week' | 'month' | 'year';
    day?: string;
  };
  StatsSub: {
    categoryId: number;
    mode?: 'week' | 'month' | 'year';
    day?: string;
  };
};
export type AccountsStackParams = {Accounts: undefined};
export type MoreStackParams = {
  More: undefined;
  TransactionSettings: undefined;
  PaymentApps: undefined;
  Backup: undefined;
  Repeats: undefined;
  RepeatEdit: {recurrenceId?: number};
  Categories: undefined;
  CategorySubs: {categoryId: number};
  CategoryEdit: {categoryId?: number; parentId?: number};
  ImportExport: undefined;
};
export type TabParams = {
  DailyTab: NavigatorScreenParams<DailyStackParams>;
  StatsTab: NavigatorScreenParams<StatsStackParams>;
  AccountsTab: NavigatorScreenParams<AccountsStackParams>;
  MoreTab: NavigatorScreenParams<MoreStackParams>;
};
export type RootParams = {
  Tabs: NavigatorScreenParams<TabParams>;
  TxEdit: {transactionId?: number; day?: string};
  ScanQr: undefined;
};
