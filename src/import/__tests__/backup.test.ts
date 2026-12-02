/**
 * @jest-environment node
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {drizzle} from 'drizzle-orm/better-sqlite3';
import * as schema from '~/db/schema';
import {
  deleteCategory,
  loadAll,
  rememberUpiPayee,
  resetAll,
  saveCategory,
} from '~/api/repo';
import {exportCsv} from '~/export/csv';
import {applyBundle, loadRealbyte, previewBundle} from '~/import/realbyte';
import {exportJson, parseJson} from '~/import/json';
import {
  newAppDb,
  openSourceCopy,
  sqlExecutor,
} from '../../../scripts/nodeAdapters';

const SOURCE =
  process.env.MM_REALBYTE_SOURCE ??
  path.join(os.homedir(), 'Downloads/money-manager/money.sqlite');
// describe.skip still runs the body, so skip without calling it when missing.
const realData = fs.existsSync(SOURCE)
  ? describe
  : // eslint-disable-next-line jest/no-disabled-tests
    (name: string, _body: () => void) => describe.skip(name, () => {});

function fresh() {
  const raw = newAppDb(':memory:');
  return {raw, db: drizzle(raw, {schema}), exec: sqlExecutor(raw)};
}

describe('JSON backup validation', () => {
  it('rejects garbage and foreign files', () => {
    expect(parseJson('not json').issues[0].code).toBe('json-parse');
    expect(parseJson('{"a":1}').issues[0].code).toBe('json-format');
    expect(
      parseJson('{"format":"money-manager","version":99}').issues[0].code,
    ).toBe('json-version');
    expect(
      parseJson('{"format":"money-manager","version":1}').bundle,
    ).toBeNull();
  });
  it('flags dangling references', () => {
    const text = JSON.stringify({
      format: 'money-manager',
      version: 1,
      settings: {},
      accounts: [{id: 1, name: 'Cash', kind: 'cash', openingMinor: 0}],
      categories: [],
      recurrences: [],
      transactions: [
        {
          id: 1,
          type: 'expense',
          amountMinor: 100,
          day: '2026-01-01',
          accountId: 9,
          categoryId: null,
        },
      ],
    });
    expect(parseJson(text).issues[0].code).toBe('json-ref');
  });
});

describe('CSV export', () => {
  it('quotes fields and writes rupees', async () => {
    const {db, exec} = fresh();
    await applyBundle(exec, {
      accounts: [
        {
          ref: 'a',
          sourceUid: null,
          name: 'Cash',
          kind: 'cash',
          openingMinor: 0,
          color: '#000',
          sort: 0,
        },
      ],
      categories: [
        {
          ref: 'c',
          sourceUid: null,
          name: 'Food',
          type: 'expense',
          parentUid: null,
          icon: 'food',
          color: '#111',
          monthlyCapMinor: null,
          sort: 0,
        },
      ],
      transactions: [
        {
          sourceUid: null,
          type: 'expense',
          amountMinor: 12345,
          description: 'Tea, "chai"',
          note: null,
          categoryUid: 'c',
          accountUid: 'a',
          toAccountUid: null,
          occurredAt: '2026-01-02T10:00:00+05:30',
          day: '2026-01-02',
        },
        {
          sourceUid: null,
          type: 'expense',
          amountMinor: 83500,
          description: 'Hotel',
          note: null,
          categoryUid: 'c',
          accountUid: 'a',
          toAccountUid: null,
          occurredAt: '2026-01-03T10:00:00+05:30',
          day: '2026-01-03',
          currency: 'USD',
          foreignAmountMinor: 1000,
        },
      ],
      recurrences: [],
      settings: {},
    });
    const csv = exportCsv(await loadAll(db));
    expect(csv.split('\n')[0]).toBe(
      'Date,Type,Category,Subcategory,Account,To account,Description,Note,Amount,Currency,Original amount,Original currency',
    );
    expect(csv.split('\n')[1]).toBe(
      '2026-01-02,expense,Food,,Cash,,"Tea, ""chai""",,123.45,INR,,',
    );
    expect(csv.split('\n')[2]).toBe(
      '2026-01-03,expense,Food,,Cash,,Hotel,,835.00,INR,10.00,USD',
    );
  });
});

realData('own JSON round trip + merge/replace (real data, temp copy)', () => {
  const src = openSourceCopy(SOURCE);
  afterAll(() => src.close());
  const {bundle} = loadRealbyte(src.db);
  // counts come from the source so the suite works on any Realbyte backup
  const TX = bundle.transactions.length;
  const CATS = bundle.categories.length;

  it('export → parse → replace into an empty DB reproduces everything', async () => {
    const a = fresh();
    await applyBundle(a.exec, bundle);
    const snap = await loadAll(a.db);
    const json = exportJson(snap, new Date('2026-09-01T00:00:00Z'));
    const parsed = parseJson(json);
    expect(parsed.issues).toEqual([]);

    const b = fresh();
    const r = await applyBundle(b.exec, parsed.bundle!);
    expect(r.added).toEqual({
      accounts: 3,
      categories: CATS,
      transactions: TX,
      recurrences: 5,
    });
    const snap2 = await loadAll(b.db);
    const sum = (s: typeof snap) =>
      s.transactions.reduce(
        (x, t) =>
          x +
          (t.type === 'expense'
            ? -t.amountMinor
            : t.type === 'income'
            ? t.amountMinor
            : 0),
        0,
      );
    expect(sum(snap2)).toBe(sum(snap));
    expect(
      snap2.categories.filter(c => c.monthlyCapMinor !== null),
    ).toHaveLength(5);
    expect(snap2.settings.weekStartDay).toBe('0');
  });

  it('merging the same backup back reports all duplicates and adds nothing', async () => {
    const a = fresh();
    await applyBundle(a.exec, bundle);
    const parsed = parseJson(exportJson(await loadAll(a.db)));
    const preview = await previewBundle(a.exec, parsed.bundle!);
    expect(preview).toMatchObject({
      newTransactions: 0,
      duplicateTransactions: TX,
    });
    const r = await applyBundle(a.exec, parsed.bundle!);
    expect(r.added).toEqual({
      accounts: 0,
      categories: 0,
      transactions: 0,
      recurrences: 0,
    });
  });

  it('realbyte file merged into a DB restored from JSON adds nothing (uid then day+amount+description)', async () => {
    const a = fresh();
    await applyBundle(a.exec, bundle);
    // simulate a user-created history: strip source uids by exporting without them
    const snap = await loadAll(a.db);
    const stripped = JSON.parse(exportJson(snap));
    for (const k of ['accounts', 'categories', 'transactions', 'recurrences']) {
      for (const row of stripped[k]) {
        row.sourceUid = null;
      }
    }
    const b = fresh();
    await applyBundle(b.exec, parseJson(JSON.stringify(stripped)).bundle!);
    const preview = await previewBundle(b.exec, bundle);
    expect(preview.duplicateTransactions).toBe(TX);
    const r = await applyBundle(b.exec, bundle);
    expect(r.added.transactions).toBe(0);
    expect(r.added.categories).toBe(0);
    expect(r.added.accounts).toBe(0);
  });

  it('replace all = reset then import', async () => {
    const a = fresh();
    await applyBundle(a.exec, bundle);
    await resetAll(a.db);
    expect((await loadAll(a.db)).transactions).toHaveLength(0);
    const r = await applyBundle(a.exec, bundle);
    expect(r.added.transactions).toBe(TX);
  });
});

describe('UPI payee memory', () => {
  it('is upserted, survives a JSON backup round-trip, and follows category moves', async () => {
    const {db, exec} = fresh();
    const food = await saveCategory(db, null, {
      name: 'Food',
      type: 'expense',
      parentId: null,
      icon: 'food',
      color: '#111',
      monthlyCapMinor: null,
    });
    const other = await saveCategory(db, null, {
      name: 'Other',
      type: 'expense',
      parentId: null,
      icon: 'spark',
      color: '#222',
      monthlyCapMinor: null,
    });
    await rememberUpiPayee(db, ' Shop@OKHDFC ', {
      name: 'Shop',
      categoryId: other,
      description: 'Old',
      note: 'old note',
    });
    await rememberUpiPayee(db, 'shop@okhdfc', {
      name: 'Sharma Store',
      categoryId: food,
      description: ' Groceries ',
      note: '',
    });
    let snap = await loadAll(db);
    expect(snap.upiPayees).toHaveLength(1);
    expect(snap.upiPayees[0]).toMatchObject({
      upiId: 'shop@okhdfc',
      name: 'Sharma Store',
      categoryId: food,
      description: 'Groceries',
      note: null,
    });

    const json = exportJson(snap);
    await resetAll(db);
    expect((await loadAll(db)).upiPayees).toHaveLength(0);
    const parsed = parseJson(json);
    await applyBundle(exec, parsed.bundle!);
    snap = await loadAll(db);
    const restoredFood = snap.categories.find(c => c.name === 'Food')!.id;
    expect(snap.upiPayees[0]).toMatchObject({
      upiId: 'shop@okhdfc',
      categoryId: restoredFood,
      description: 'Groceries',
    });

    const restoredOther = snap.categories.find(c => c.name === 'Other')!.id;
    await deleteCategory(db, restoredFood, restoredOther);
    expect((await loadAll(db)).upiPayees[0].categoryId).toBe(restoredOther);
  });
});
