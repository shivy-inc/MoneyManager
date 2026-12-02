import {monthPeriod, shiftMonth} from './periods';
import type {AccountLite, TxLite} from './types';

/** balance = opening + income − expense − transfers out + transfers in (optionally up to a day). */
export function accountBalances(
  accounts: AccountLite[],
  txs: TxLite[],
  upToDay?: string,
): Map<number, number> {
  const bal = new Map(accounts.map(a => [a.id, a.openingMinor]));
  const add = (id: number | null, v: number) => {
    if (id !== null && bal.has(id)) {
      bal.set(id, (bal.get(id) ?? 0) + v);
    }
  };
  for (const t of txs) {
    if (upToDay && t.day > upToDay) {
      continue;
    }
    if (t.type === 'income') {
      add(t.accountId, t.amountMinor);
    } else if (t.type === 'expense') {
      add(t.accountId, -t.amountMinor);
    } else {
      add(t.accountId, -t.amountMinor);
      add(t.toAccountId, t.amountMinor);
    }
  }
  return bal;
}

export function netWorth(balances: Map<number, number>): number {
  let sum = 0;
  for (const v of balances.values()) {
    sum += v;
  }
  return sum;
}

/** Net worth at the end of each of the last `n` months ending at `endKey`. */
export function netWorthSeries(
  accounts: AccountLite[],
  txs: TxLite[],
  endKey: string,
  n = 12,
): {month: string; valueMinor: number}[] {
  const out: {month: string; valueMinor: number}[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const month = shiftMonth(endKey, -i);
    const {end} = monthPeriod(month, 1);
    out.push({
      month,
      valueMinor: netWorth(accountBalances(accounts, txs, end)),
    });
  }
  return out;
}
