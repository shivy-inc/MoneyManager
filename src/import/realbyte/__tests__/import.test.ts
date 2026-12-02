/**
 * @jest-environment node
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  applyMigrations,
  newAppDb,
  openSourceCopy,
  sqlExecutor,
} from '../../../../scripts/nodeAdapters';
import {applyBundle, hasErrors, loadRealbyte} from '..';
import {coreDataToIst, istParts, toMinor} from '../map';

const SOURCE = path.join(os.homedir(), 'Downloads/money-manager/money.sqlite');
// describe.skip still runs the body, so skip without calling it when missing.
const realData = fs.existsSync(SOURCE)
  ? describe
  : // eslint-disable-next-line jest/no-disabled-tests
    (name: string, _body: () => void) => describe.skip(name, () => {});

describe('realbyte mapping helpers', () => {
  it('converts Core Data seconds to Asia/Kolkata local time', () => {
    // 782392860 + 978307200 = 1760700060 → 2025-10-17 18:11:00 IST... check day only
    expect(coreDataToIst(782392860).day).toBe('2025-10-17');
    expect(coreDataToIst(0).iso).toBe('2001-01-01T05:30:00+05:30');
  });
  it('rolls over to the next local day after 18:30 UTC', () => {
    // 2024-01-01T19:00:00Z is 2024-01-02 00:30 IST
    expect(istParts(Date.UTC(2024, 0, 1, 19, 0, 0) / 1000).day).toBe(
      '2024-01-02',
    );
  });
  it('rounds float rupees to integer paise', () => {
    expect(toMinor(321.4)).toBe(32140);
    expect(toMinor(2466.78)).toBe(246678);
    expect(toMinor(10407.97)).toBe(1040797);
  });
});

realData('Realbyte import against the real database (temp copy)', () => {
  const src = openSourceCopy(SOURCE);
  const {bundle, summary} = loadRealbyte(src.db);
  const out = path.join(
    fs.mkdtempSync(path.join(os.tmpdir(), 'mm-app-')),
    'app.sqlite',
  );
  const app = newAppDb(out);
  const exec = sqlExecutor(app);
  let first: Awaited<ReturnType<typeof applyBundle>>;

  beforeAll(async () => {
    first = await applyBundle(exec, bundle);
  });
  afterAll(() => {
    app.close();
    src.close();
    fs.rmSync(path.dirname(out), {recursive: true, force: true});
  });

  it('has no validation errors', () => {
    expect(summary.issues.filter(i => i.level === 'error')).toEqual([]);
    expect(hasErrors(summary)).toBe(false);
  });

  it('matches the expected row counts', () => {
    expect(summary).toMatchObject({
      accounts: 3,
      topLevelCategories: 36,
      subCategories: 72,
      income: 98,
      expense: 3410,
      transfers: 13,
      recurrences: 5,
      caps: 5,
      firstDay: '2022-10-10',
      lastDay: '2026-08-31',
    });
    const count = (sql: string) => (app.prepare(sql).get() as {c: number}).c;
    expect(count('select count(*) c from accounts')).toBe(3);
    expect(
      count('select count(*) c from categories where parent_id is null'),
    ).toBe(36);
    expect(
      count('select count(*) c from categories where parent_id is not null'),
    ).toBe(72);
    expect(
      count("select count(*) c from transactions where type='income'"),
    ).toBe(98);
    expect(
      count("select count(*) c from transactions where type='expense'"),
    ).toBe(3410);
    expect(
      count("select count(*) c from transactions where type='transfer'"),
    ).toBe(13);
    expect(count('select count(*) c from recurrences')).toBe(5);
    expect(
      count(
        'select count(*) c from categories where monthly_cap_minor is not null',
      ),
    ).toBe(5);
  });

  it('monthly income/expense totals equal the source', () => {
    const source = src.raw
      .prepare(
        `select substr(ZTXDATESTR,1,7) m, ZDO_TYPE t, cast(round(sum(ZAMOUNT)*100) as integer) minor
           from ZINOUTCOME where ZISDEL=0 and ZDO_TYPE in (0,1) group by 1,2`,
      )
      .all() as {m: string; t: number | string; minor: number}[];
    const mine = app
      .prepare(
        `select substr(day,1,7) m, type, sum(amount_minor) minor
           from transactions where type in ('income','expense') group by 1,2`,
      )
      .all() as {m: string; type: string; minor: number}[];
    const key = (m: string, t: string) => `${m}|${t}`;
    const expected = new Map(
      source.map(r => [
        key(r.m, Number(r.t) === 0 ? 'income' : 'expense'),
        r.minor,
      ]),
    );
    const actual = new Map(mine.map(r => [key(r.m, r.type), r.minor]));
    expect(expected.size).toBeGreaterThan(40);
    expect(actual.size).toBe(expected.size);
    for (const [k, v] of expected) {
      // sub-paise float noise in the source is at most 1 paisa per row
      expect(Math.abs((actual.get(k) ?? NaN) - v)).toBeLessThanOrEqual(1);
    }
    const exact = [...expected].filter(([k, v]) => actual.get(k) === v).length;
    console.log(
      `monthly totals: ${exact}/${expected.size} exact, rest within 1 paisa`,
    );
  });

  it("every transaction's day equals the source ZTXDATESTR", () => {
    const rows = src.raw
      .prepare('select ZUID, ZTXDATESTR from ZINOUTCOME where ZISDEL=0')
      .all() as {ZUID: string; ZTXDATESTR: string}[];
    const days = new Map(
      (
        app.prepare('select source_uid, day from transactions').all() as {
          source_uid: string;
          day: string;
        }[]
      ).map(r => [r.source_uid, r.day]),
    );
    let checked = 0;
    for (const r of rows) {
      const mine = days.get(String(r.ZUID));
      if (mine === undefined) {
        continue; // second transfer leg is collapsed into the first
      }
      checked++;
      expect(mine).toBe(r.ZTXDATESTR);
    }
    expect(checked).toBe(3521);
  });

  it('collapses transfers into pairs with from/to accounts', () => {
    const t = app
      .prepare(
        "select account_id, to_account_id, category_id from transactions where type='transfer'",
      )
      .all() as {
      account_id: number;
      to_account_id: number;
      category_id: number | null;
    }[];
    expect(t).toHaveLength(13);
    for (const r of t) {
      expect(r.category_id).toBeNull();
      expect(r.to_account_id).not.toBe(r.account_id);
    }
  });

  it('maps settings and caps', () => {
    const s = Object.fromEntries(
      (
        app.prepare('select key, value from settings').all() as {
          key: string;
          value: string;
        }[]
      ).map(r => [r.key, r.value]),
    );
    expect(s).toMatchObject({
      currency: 'INR',
      monthStartDay: '1',
      weekStartDay: '0',
      autocomplete: '1',
    });
  });

  it('importing twice adds 0 rows', async () => {
    expect(first.added.transactions).toBe(3521);
    const again = await applyBundle(exec, bundle);
    expect(again.added).toEqual({
      accounts: 0,
      categories: 0,
      transactions: 0,
      recurrences: 0,
    });
    const total = (
      app.prepare('select count(*) c from transactions').get() as {c: number}
    ).c;
    expect(total).toBe(3521);
  });
});

describe('migrations helper', () => {
  it('exports applyMigrations', () => {
    expect(typeof applyMigrations).toBe('function');
  });
});
