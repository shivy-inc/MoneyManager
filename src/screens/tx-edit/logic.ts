import type {TxType} from '~/domain';
import {positiveAmount} from '~/domain';

export type Sheet = 'cat' | 'acc' | 'to' | 'date';

export interface TxFormPicks {
  categoryId: number | null;
  accountId: number | null;
  toAccountId: number | null;
}

/** Paise when the form is complete, else the message to show. */
export function validateTx(
  kind: TxType,
  amount: string,
  picks: TxFormPicks,
): {minor: number; accountId: number} | {error: string} {
  const minor = positiveAmount(amount);
  if (!minor) {
    return {error: 'Enter an amount greater than zero.'};
  }
  if (picks.accountId === null) {
    return {error: 'Choose an account.'};
  }
  if (kind === 'transfer') {
    if (picks.toAccountId === null || picks.toAccountId === picks.accountId) {
      return {error: 'Choose two different accounts.'};
    }
  } else if (picks.categoryId === null) {
    return {error: 'Choose a category.'};
  }
  return {minor, accountId: picks.accountId};
}

/** New entries are guided amount → category → account (→ to account): the first missing pick. */
export function nextStep(kind: TxType, picks: TxFormPicks): Sheet | null {
  if (kind !== 'transfer' && picks.categoryId === null) {
    return 'cat';
  }
  if (picks.accountId === null) {
    return 'acc';
  }
  if (kind === 'transfer' && picks.toAccountId === null) {
    return 'to';
  }
  return null;
}
