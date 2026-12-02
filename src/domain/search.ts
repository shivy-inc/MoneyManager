import {formatMoney} from './money';
import type {AccountLite, CatLite, TxLite} from './types';

export interface TxFilter {
  query?: string;
  /** Top-level category ids; empty/undefined = all. */
  categoryIds?: number[];
}

/** Case-insensitive match over description, note, category, account and amount. */
export function filterTransactions(
  txs: TxLite[],
  cats: CatLite[],
  accounts: AccountLite[],
  filter: TxFilter,
): TxLite[] {
  const catById = new Map(cats.map(c => [c.id, c]));
  const accById = new Map(accounts.map(a => [a.id, a]));
  const q = filter.query?.trim().toLowerCase() ?? '';
  const ids = filter.categoryIds?.length ? new Set(filter.categoryIds) : null;
  return txs.filter(t => {
    if (ids) {
      const c = t.categoryId === null ? undefined : catById.get(t.categoryId);
      const top = c ? c.parentId ?? c.id : null;
      if (top === null || !ids.has(top)) {
        return false;
      }
    }
    if (!q) {
      return true;
    }
    const cat = t.categoryId === null ? undefined : catById.get(t.categoryId);
    const hay = [
      t.description,
      t.note,
      cat?.name,
      accById.get(t.accountId)?.name,
      formatMoney(t.amountMinor, {symbol: false}),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

/** Distinct past descriptions matching a prefix (for autocomplete), most frequent first. */
export function suggestDescriptions(
  txs: TxLite[],
  prefix: string,
  limit = 5,
): string[] {
  const p = prefix.trim().toLowerCase();
  if (!p) {
    return [];
  }
  const counts = new Map<string, number>();
  for (const t of txs) {
    const d = t.description?.trim();
    if (d && d.toLowerCase().startsWith(p) && d.toLowerCase() !== p) {
      counts.set(d, (counts.get(d) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(e => e[0]);
}
