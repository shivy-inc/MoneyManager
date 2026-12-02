import type {TxLite} from '~/domain';

let nextId = 1;

/** A transaction for domain tests; override any field. */
export const tx = (p: Partial<TxLite>): TxLite => ({
  id: nextId++,
  type: 'expense',
  amountMinor: 0,
  description: null,
  note: null,
  categoryId: null,
  accountId: 1,
  toAccountId: null,
  day: '2026-08-10',
  ...p,
});
