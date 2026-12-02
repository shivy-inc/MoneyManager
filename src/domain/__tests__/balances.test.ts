import {accountBalances, netWorth} from '..';
import type {AccountLite} from '..';
import {tx} from '~/test-utils/domain';

describe('balances', () => {
  const accounts: AccountLite[] = [
    {id: 1, name: 'Cash', kind: 'cash', openingMinor: 10000},
    {id: 2, name: 'Bank', kind: 'bank', openingMinor: 0},
  ];
  it('opening + income − expense − transfers out + transfers in', () => {
    const txs = [
      tx({accountId: 2, type: 'income', amountMinor: 100000}),
      tx({accountId: 2, type: 'expense', amountMinor: 25000}),
      tx({
        accountId: 2,
        type: 'transfer',
        toAccountId: 1,
        amountMinor: 30000,
      }),
    ];
    const b = accountBalances(accounts, txs);
    expect(b.get(1)).toBe(40000);
    expect(b.get(2)).toBe(45000);
    expect(netWorth(b)).toBe(85000); // transfers do not change net worth
  });
});
