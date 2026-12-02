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

export type SnapshotPart = keyof Snapshot;
export const ALL_PARTS: SnapshotPart[] = [
  'accounts',
  'categories',
  'transactions',
  'recurrences',
  'settings',
  'upiPayees',
];

/** Read only the given tables (a write usually touches one or two). */
export async function loadParts(
  db: AnyDb,
  parts: SnapshotPart[],
): Promise<Partial<Snapshot>> {
  const read: {[K in SnapshotPart]: () => Promise<Snapshot[K]>} = {
    accounts: () =>
      db.select().from(accounts).orderBy(accounts.sort, accounts.id),
    categories: () =>
      db.select().from(categories).orderBy(categories.sort, categories.id),
    transactions: () =>
      db
        .select()
        .from(transactions)
        .orderBy(
          sql`${transactions.day} desc`,
          sql`${transactions.occurredAt} desc`,
          sql`${transactions.id} desc`,
        ),
    recurrences: () => db.select().from(recurrences).orderBy(recurrences.id),
    settings: async () =>
      Object.fromEntries(
        (await db.select().from(settings)).map(x => [x.key, x.value]),
      ),
    upiPayees: () => db.select().from(upiPayees).orderBy(upiPayees.upiId),
  };
  const values = await Promise.all(parts.map(p => read[p]()));
  return Object.fromEntries(parts.map((p, i) => [p, values[i]]));
}

export async function loadAll(db: AnyDb): Promise<Snapshot> {
  return (await loadParts(db, ALL_PARTS)) as Snapshot;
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
