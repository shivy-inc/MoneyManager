export type TxType = 'expense' | 'income' | 'transfer';

export interface TxLite {
  id: number;
  type: TxType;
  amountMinor: number;
  description: string | null;
  note: string | null;
  categoryId: number | null;
  accountId: number;
  toAccountId: number | null;
  day: string; // YYYY-MM-DD
  /** Set when typed in a sub currency (amountMinor is then the converted main amount). */
  currency?: string | null;
  foreignAmountMinor?: number | null;
}
export interface CatLite {
  id: number;
  name: string;
  type: 'expense' | 'income';
  parentId: number | null;
  color: string | null;
  icon: string | null;
  monthlyCapMinor: number | null;
  sort?: number;
}
export interface AccountLite {
  id: number;
  name: string;
  kind: string;
  openingMinor: number;
  color?: string | null;
  archived?: boolean;
  sort?: number;
}
