import {
  insertTransaction,
  loadAll,
  archiveAccount,
  countAccountUsage,
  deleteAccount,
  saveAccount,
} from '../repo';
import {base, setup} from '~/test-utils/db';

describe('repo: accounts', () => {
  it('accounts: unused ones delete, used ones refuse and can be archived', async () => {
    const db = setup();
    const a = await saveAccount(db, null, {
      name: 'A',
      kind: 'bank',
      openingMinor: 0,
    });
    const b = await saveAccount(db, null, {
      name: 'B',
      kind: 'cash',
      openingMinor: 0,
    });
    const c = await saveAccount(db, null, {
      name: 'C',
      kind: 'card',
      openingMinor: 0,
    });
    await insertTransaction(db, {
      ...base,
      type: 'transfer',
      amountMinor: 100,
      accountId: a,
      toAccountId: b,
      day: '2026-08-01',
    });
    expect(await countAccountUsage(db, b)).toEqual({
      transactions: 1,
      repeats: 0,
    });
    await expect(deleteAccount(db, b)).rejects.toThrow('in use');
    await deleteAccount(db, c);
    await archiveAccount(db, b);
    const snap = await loadAll(db);
    expect(snap.accounts.map(x => [x.name, x.archived])).toEqual([
      ['A', false],
      ['B', true],
    ]);
    expect(snap.transactions).toHaveLength(1);
  });
});
