import {eq, or, sql} from 'drizzle-orm';
import {accounts, transactions, recurrences} from '~/db/schema';
import * as schema from '~/db/schema';
import type {AnyDb} from './db';

// ---- accounts
export async function saveAccount(
  db: AnyDb,
  id: number | null,
  v: {name: string; kind: schema.Account['kind']; openingMinor: number},
): Promise<number> {
  if (id === null) {
    const max = await db
      .select({m: sql<number>`coalesce(max(${accounts.sort}), 0)`})
      .from(accounts);
    const row = await db
      .insert(accounts)
      .values({...v, sort: (max[0]?.m ?? 0) + 1})
      .returning({id: accounts.id});
    return row[0].id;
  }
  await db.update(accounts).set(v).where(eq(accounts.id, id));
  return id;
}

/** How many transactions (either side of a transfer) and repeats use an account. */
export async function countAccountUsage(
  db: AnyDb,
  id: number,
): Promise<{transactions: number; repeats: number}> {
  const tx = await db
    .select({n: sql<number>`count(*)`})
    .from(transactions)
    .where(
      or(eq(transactions.accountId, id), eq(transactions.toAccountId, id)),
    );
  const rec = await db
    .select({n: sql<number>`count(*)`})
    .from(recurrences)
    .where(or(eq(recurrences.accountId, id), eq(recurrences.toAccountId, id)));
  return {transactions: Number(tx[0]?.n ?? 0), repeats: Number(rec[0]?.n ?? 0)};
}

/** Delete an unused account. Refuses if any transaction or repeat references it. */
export async function deleteAccount(db: AnyDb, id: number): Promise<void> {
  const used = await countAccountUsage(db, id);
  if (used.transactions || used.repeats) {
    throw new Error('Account is in use; archive it instead');
  }
  await db.delete(accounts).where(eq(accounts.id, id));
}

/** Hide an account from lists, pickers and the balance; its history is kept. */
export async function archiveAccount(db: AnyDb, id: number): Promise<void> {
  await db.update(accounts).set({archived: true}).where(eq(accounts.id, id));
}
