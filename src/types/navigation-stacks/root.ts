import type {NavigatorScreenParams} from '@react-navigation/native';

export type DailyStackParams = {
  Daily: undefined;
  AllTransactions: undefined;
};
export type StatsStackParams = {
  Stats: undefined;
  StatsCategory: {categoryId: number; month?: string};
};
export type AccountsStackParams = {Accounts: undefined};
export type MoreStackParams = {
  More: undefined;
  TransactionSettings: undefined;
  Backup: undefined;
  Repeats: undefined;
  Categories: undefined;
  CategoryEdit: {categoryId?: number};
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
