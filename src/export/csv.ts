import type {Snapshot} from '~/api/repo';

const esc = (v: string): string =>
  /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

/** Transactions as CSV: Date,Type,Category,Subcategory,Account,To account,Description,Note,Amount,Currency */
export function exportCsv(s: Snapshot): string {
  const cat = new Map(s.categories.map(c => [c.id, c]));
  const acc = new Map(s.accounts.map(a => [a.id, a.name]));
  const currency = s.settings.currency || 'INR';
  const rows = [
    [
      'Date',
      'Type',
      'Category',
      'Subcategory',
      'Account',
      'To account',
      'Description',
      'Note',
      'Amount',
      'Currency',
    ],
  ];
  const sorted = [...s.transactions].sort((a, b) =>
    a.day < b.day ? -1 : a.day > b.day ? 1 : a.id - b.id,
  );
  for (const t of sorted) {
    const c = t.categoryId === null ? undefined : cat.get(t.categoryId);
    const parent = c?.parentId ? cat.get(c.parentId) : undefined;
    rows.push([
      t.day,
      t.type,
      parent?.name ?? c?.name ?? '',
      parent ? c?.name ?? '' : '',
      acc.get(t.accountId) ?? '',
      t.toAccountId ? acc.get(t.toAccountId) ?? '' : '',
      t.description ?? '',
      t.note ?? '',
      (t.amountMinor / 100).toFixed(2),
      currency,
    ]);
  }
  return rows.map(r => r.map(esc).join(',')).join('\n') + '\n';
}
