/** Minimal read-only SQL surface so the same code runs on better-sqlite3 (Node) and op-sqlite (app). */
export interface SourceDb {
  all<T = Record<string, unknown>>(sql: string): T[];
}

export interface SrcCurrency {
  ZISO: string | null;
  ZSYMBOL: string | null;
  ZISMAINCURRENCY: number | null;
}
export interface SrcAsset {
  ZUID: string | number;
  ZNICNAME: string | null;
  ZGROUPUID: string | number | null;
  ZLEFTMONEY: number | null;
  ZORDER: number | null;
}
export interface SrcCategory {
  ZUID: string | number;
  ZNAME: string | null;
  ZDOTYPE: number;
  ZSTATUS: number | null;
  ZPUID: string | number | null;
  ZORDER: number | null;
}
export interface SrcTx {
  ZUID: string | number;
  ZDATE: number;
  ZTXDATESTR: string;
  ZDO_TYPE: number;
  ZAMOUNT: number;
  ZCONTENT: string | null;
  ZMEMO: string | null;
  ZCATEGORYUID: string | number | null;
  ZASSETUID: string | number | null;
  ZTOASSETUID: string | number | null;
  ZTXUIDTRANS: string | number | null;
}
export interface SrcRepeat {
  ZUID: string | number;
  ZDOTYPE: number;
  ZREPEATTYPE: number;
  ZNEXTDATE: number;
  ZENDDATE: number | null;
  ZAMOUNTSUB: number;
  ZASSETUID: string | number | null;
  ZTOASSETUID: string | number | null;
  ZCATEGORYUID: string | number | null;
  ZPAYEE: string | null;
  ZMEMO: string | null;
}
export interface SrcBudget {
  ZUID: string | number;
  ZTARGETUID: string | number;
}
export interface SrcBudgetAmount {
  ZBUDGETUID: string;
  ZAMOUNT: number;
}
export interface SrcEtc {
  ZDATAYTYPEKEY: string | null;
  ZDATA: string | null;
}
export interface SrcAssetGroup {
  ZUID: string | number;
  ZASSETGROUPNAME: string | null;
}

export interface SourceData {
  currencies: SrcCurrency[];
  assetGroups: SrcAssetGroup[];
  assets: SrcAsset[];
  categories: SrcCategory[];
  transactions: SrcTx[];
  repeats: SrcRepeat[];
  budgets: SrcBudget[];
  budgetAmounts: SrcBudgetAmount[];
  etc: SrcEtc[];
}

// ---- mapped (app-side) rows; references use source uids, ids are assigned on write ----
export type AccountKind = 'cash' | 'bank' | 'card' | 'savings' | 'other';

export interface MappedAccount {
  /** Key other rows in the bundle use to refer to this account. */
  ref: string;
  sourceUid: string | null;
  name: string;
  kind: AccountKind;
  openingMinor: number;
  color: string;
  sort: number;
}
export interface MappedCategory {
  ref: string;
  sourceUid: string | null;
  name: string;
  type: 'expense' | 'income';
  parentUid: string | null;
  icon: string;
  color: string;
  monthlyCapMinor: number | null;
  sort: number;
}
export interface MappedTransaction {
  sourceUid: string | null;
  type: 'expense' | 'income' | 'transfer';
  amountMinor: number;
  description: string | null;
  note: string | null;
  categoryUid: string | null;
  accountUid: string;
  toAccountUid: string | null;
  occurredAt: string;
  day: string;
  currency?: string | null;
  foreignAmountMinor?: number | null;
}
export interface MappedRecurrence {
  sourceUid: string | null;
  type: 'expense' | 'income' | 'transfer';
  amountMinor: number;
  description: string | null;
  categoryUid: string | null;
  accountUid: string;
  toAccountUid: string | null;
  every: number;
  nextDate: string;
  endDate: string | null;
}
export interface MappedBundle {
  accounts: MappedAccount[];
  categories: MappedCategory[];
  transactions: MappedTransaction[];
  recurrences: MappedRecurrence[];
  settings: Record<string, string>;
  /** Scanned UPI ID → category memory (own-format backups only). */
  upiPayees?: MappedUpiPayee[];
}
export interface MappedUpiPayee {
  upiId: string;
  name: string | null;
  categoryUid: string | null;
  description?: string | null;
  note?: string | null;
}

export interface ImportIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
}
export interface ImportSummary {
  accounts: number;
  topLevelCategories: number;
  subCategories: number;
  income: number;
  expense: number;
  transfers: number;
  recurrences: number;
  caps: number;
  firstDay: string | null;
  lastDay: string | null;
  issues: ImportIssue[];
}
