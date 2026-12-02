import {eq} from 'drizzle-orm';
import {transactions, recurrences} from '~/db/schema';
import {dueOccurrences} from '~/domain';
import type {AnyDb} from './db';
import {makeOccurredAt} from './transactions';

// ---- recurrences
/** Create every due transaction, then advance nextDate. Safe to call repeatedly. */
export async function runDueRecurrences(
  db: AnyDb,
  today: string,
  now: Date = new Date(),
): Promise<number> {
  const recs = await db.select().from(recurrences);
  let created = 0;
  for (const r of recs) {
    if (r.nextDate > today || (r.endDate && r.nextDate > r.endDate)) {
      continue;
    }
    const {dates, next} = dueOccurrences(r.nextDate, r.every, today, r.endDate);
    for (const day of dates) {
      await db.insert(transactions).values({
        type: r.type,
        amountMinor: r.amountMinor,
        description: r.description,
        note: null,
        categoryId: r.type === 'transfer' ? null : r.categoryId,
        accountId: r.accountId,
        toAccountId: r.type === 'transfer' ? r.toAccountId : null,
        occurredAt: makeOccurredAt(day, now),
        day,
        recurrenceId: r.id,
      });
      created++;
    }
    await db
      .update(recurrences)
      .set({nextDate: next})
      .where(eq(recurrences.id, r.id));
  }
  return created;
}

export type RecurrenceInput = {
  type: 'expense' | 'income' | 'transfer';
  amountMinor: number;
  description: string | null;
  categoryId: number | null;
  accountId: number;
  toAccountId: number | null;
  every: number;
  nextDate: string;
};

/** Create (id null) or update a repeat. Already-created transactions are not touched. */
export async function saveRecurrence(
  db: AnyDb,
  id: number | null,
  input: RecurrenceInput,
): Promise<void> {
  const row = {
    ...input,
    description: input.description?.trim() || null,
    categoryId: input.type === 'transfer' ? null : input.categoryId,
    toAccountId: input.type === 'transfer' ? input.toAccountId : null,
  };
  if (id) {
    await db.update(recurrences).set(row).where(eq(recurrences.id, id));
  } else {
    await db.insert(recurrences).values(row);
  }
}

export async function deleteRecurrence(db: AnyDb, id: number): Promise<void> {
  await db
    .update(transactions)
    .set({recurrenceId: null})
    .where(eq(transactions.recurrenceId, id));
  await db.delete(recurrences).where(eq(recurrences.id, id));
}
