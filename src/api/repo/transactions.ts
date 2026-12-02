import {eq} from 'drizzle-orm';
import {transactions, recurrences} from '~/db/schema';
import * as schema from '~/db/schema';
import {addMonths} from '~/domain';
import type {AnyDb} from './db';

const pad = (n: number) => String(n).padStart(2, '0');
/** ISO timestamp for a chosen local day, using the device's current time of day and UTC offset. */
export function makeOccurredAt(day: string, now: Date = new Date()): string {
  const off = -now.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const abs = Math.abs(off);
  return `${day}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(
    now.getSeconds(),
  )}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

export interface TxInput {
  type: 'expense' | 'income' | 'transfer';
  amountMinor: number;
  description: string | null;
  note: string | null;
  categoryId: number | null;
  accountId: number;
  toAccountId: number | null;
  day: string;
  /** Entered in a sub currency: its code and the typed amount (amountMinor is converted). */
  foreign?: {currency: string; amountMinor: number} | null;
  /** Create a monthly repeat starting next period (new transactions only). */
  repeat?: {every: number; endDate: string | null} | null;
}

function clean(input: TxInput) {
  const isTransfer = input.type === 'transfer';
  return {
    type: input.type,
    amountMinor: input.amountMinor,
    description: input.description?.trim() || null,
    note: input.note?.trim() || null,
    categoryId: isTransfer ? null : input.categoryId,
    accountId: input.accountId,
    toAccountId: isTransfer ? input.toAccountId : null,
    day: input.day,
    currency: input.foreign?.currency ?? null,
    foreignAmountMinor: input.foreign?.amountMinor ?? null,
  };
}

export async function insertTransaction(
  db: AnyDb,
  input: TxInput,
  now: Date = new Date(),
): Promise<number> {
  const c = clean(input);
  let recurrenceId: number | null = null;
  if (input.repeat) {
    const rec = await db
      .insert(recurrences)
      .values({
        type: c.type,
        amountMinor: c.amountMinor,
        description: c.description,
        categoryId: c.categoryId,
        accountId: c.accountId,
        toAccountId: c.toAccountId,
        every: input.repeat.every,
        nextDate: addMonths(c.day, input.repeat.every),
        endDate: input.repeat.endDate,
      })
      .returning({id: recurrences.id});
    recurrenceId = rec[0].id;
  }
  const row = await db
    .insert(transactions)
    .values({...c, occurredAt: makeOccurredAt(c.day, now), recurrenceId})
    .returning({id: transactions.id});
  return row[0].id;
}

export async function updateTransaction(
  db: AnyDb,
  id: number,
  input: TxInput,
  now: Date = new Date(),
): Promise<void> {
  const c = clean(input);
  const existing = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id));
  const keepTime = existing[0] && existing[0].day === c.day;
  await db
    .update(transactions)
    .set({
      ...c,
      occurredAt: keepTime
        ? existing[0].occurredAt
        : makeOccurredAt(c.day, now),
      updatedAt: new Date(now).toISOString(),
    })
    .where(eq(transactions.id, id));
}

export async function deleteTransaction(
  db: AnyDb,
  id: number,
): Promise<schema.Transaction | null> {
  const rows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id));
  if (!rows[0]) {
    return null;
  }
  await db.delete(transactions).where(eq(transactions.id, id));
  return rows[0];
}

/** Restore a deleted row exactly (Undo). */
export async function restoreTransaction(
  db: AnyDb,
  row: schema.Transaction,
): Promise<void> {
  await db.insert(transactions).values(row);
}
