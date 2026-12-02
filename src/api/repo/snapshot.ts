import {sql} from 'drizzle-orm';
import {
  accounts,
  categories,
  transactions,
  recurrences,
  settings,
  upiPayees,
} from '~/db/schema';
import * as schema from '~/db/schema';
import type {AnyDb} from './db';

export interface Snapshot {
  accounts: schema.Account[];
  categories: schema.Category[];
  transactions: schema.Transaction[];
  recurrences: schema.Recurrence[];
  settings: Record<string, string>;
  upiPayees: schema.UpiPayeeRow[];
}

export async function loadAll(db: AnyDb): Promise<Snapshot> {
  const [a, c, t, r, s, u] = await Promise.all([
    db.select().from(accounts).orderBy(accounts.sort, accounts.id),
    db.select().from(categories).orderBy(categories.sort, categories.id),
    db
      .select()
      .from(transactions)
      .orderBy(
        sql`${transactions.day} desc`,
        sql`${transactions.occurredAt} desc`,
        sql`${transactions.id} desc`,
      ),
    db.select().from(recurrences).orderBy(recurrences.id),
    db.select().from(settings),
    db.select().from(upiPayees).orderBy(upiPayees.upiId),
  ]);
  return {
    accounts: a,
    categories: c,
    transactions: t,
    recurrences: r,
    settings: Object.fromEntries(s.map(x => [x.key, x.value])),
    upiPayees: u,
  };
}

/** Wipe all user data (Reset all data). */
export async function resetAll(db: AnyDb): Promise<void> {
  await db.delete(upiPayees);
  await db.delete(transactions);
  await db.delete(recurrences);
  await db.delete(categories);
  await db.delete(accounts);
  await db.delete(settings);
}
