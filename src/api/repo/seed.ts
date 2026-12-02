import {sql} from 'drizzle-orm';
import {accounts, categories} from '~/db/schema';
import type {AnyDb} from './db';
import {saveCategory} from './categories';
import {setSetting} from './settings';
import {saveAccount} from './accounts';

const DEFAULT_EXPENSE: [string, string, string][] = [
  ['Food', 'food', '#EE6352'],
  ['Transport', 'bus', '#5C7FE0'],
  ['Housing', 'home', '#8A5CD0'],
  ['Shopping', 'bag', '#E0A030'],
  ['Bills', 'bolt', '#2BA7A0'],
  ['Health', 'heart', '#D6507F'],
  ['Other', 'spark', '#7A7A82'],
];
const DEFAULT_INCOME: [string, string][] = [
  ['Salary', 'brief'],
  ['Other income', 'income'],
];

/** Starter account + categories for a brand-new database. No-op if anything already exists. */
export async function seedDefaults(db: AnyDb): Promise<boolean> {
  const a = await db.select({n: sql<number>`count(*)`}).from(accounts);
  const c = await db.select({n: sql<number>`count(*)`}).from(categories);
  if ((a[0]?.n ?? 0) > 0 || (c[0]?.n ?? 0) > 0) {
    return false;
  }
  await saveAccount(db, null, {name: 'Cash', kind: 'cash', openingMinor: 0});
  await saveAccount(db, null, {
    name: 'Bank account',
    kind: 'bank',
    openingMinor: 0,
  });
  for (const [name, icon, color] of DEFAULT_EXPENSE) {
    await saveCategory(db, null, {
      name,
      type: 'expense',
      parentId: null,
      icon,
      color,
      monthlyCapMinor: null,
    });
  }
  for (const [name, icon] of DEFAULT_INCOME) {
    await saveCategory(db, null, {
      name,
      type: 'income',
      parentId: null,
      icon,
      color: '#3A72D4',
      monthlyCapMinor: null,
    });
  }
  for (const [k, v] of Object.entries({
    currency: 'INR',
    monthStartDay: '1',
    weekStartDay: '0',
    autocomplete: '1',
  })) {
    await setSetting(db, k, v);
  }
  return true;
}
