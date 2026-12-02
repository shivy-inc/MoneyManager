import {and, eq, inArray, or, sql} from 'drizzle-orm';
import type {BaseSQLiteDatabase} from 'drizzle-orm/sqlite-core';
import * as schema from '~/db/schema';
import {addMonths, dueOccurrences} from '~/domain';

// Works with both the sync (better-sqlite3, tests) and async (op-sqlite, app) drivers.
export type AnyDb = BaseSQLiteDatabase<'sync' | 'async', any, typeof schema>;

const {accounts, categories, transactions, recurrences, settings, upiPayees} =
  schema;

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

// ---- categories
export interface CategoryInput {
  name: string;
  type: 'expense' | 'income';
  parentId: number | null;
  icon: string | null;
  color: string | null;
  monthlyCapMinor: number | null;
}

export async function saveCategory(
  db: AnyDb,
  id: number | null,
  input: CategoryInput,
): Promise<number> {
  const values = {
    name: input.name.trim(),
    type: input.type,
    parentId: input.parentId,
    icon: input.icon,
    color: input.color,
    monthlyCapMinor: input.monthlyCapMinor,
  };
  if (id === null) {
    const max = await db
      .select({m: sql<number>`coalesce(max(${categories.sort}), 0)`})
      .from(categories);
    const row = await db
      .insert(categories)
      .values({...values, sort: (max[0]?.m ?? 0) + 1})
      .returning({id: categories.id});
    return row[0].id;
  }
  await db.update(categories).set(values).where(eq(categories.id, id));
  return id;
}

/** Transactions that would be affected by deleting a category (incl. its subcategories). */
export async function countCategoryTransactions(
  db: AnyDb,
  id: number,
): Promise<number> {
  const ids = await categoryFamily(db, id);
  const r = await db
    .select({n: sql<number>`count(*)`})
    .from(transactions)
    .where(inArray(transactions.categoryId, ids));
  return r[0]?.n ?? 0;
}

async function categoryFamily(db: AnyDb, id: number): Promise<number[]> {
  const subs = await db
    .select({id: categories.id})
    .from(categories)
    .where(eq(categories.parentId, id));
  return [id, ...subs.map(s => s.id)];
}

/** Delete a category (and its subcategories), moving transactions/recurrences to `moveToId`. */
export async function deleteCategory(
  db: AnyDb,
  id: number,
  moveToId: number | null,
): Promise<void> {
  const family = await categoryFamily(db, id);
  const used = await countCategoryTransactions(db, id);
  if (used > 0 && moveToId === null) {
    throw new Error('Choose a category to move the transactions to');
  }
  if (moveToId !== null && family.includes(moveToId)) {
    throw new Error('Cannot move transactions into the category being deleted');
  }
  if (moveToId !== null) {
    await db
      .update(transactions)
      .set({categoryId: moveToId})
      .where(inArray(transactions.categoryId, family));
    await db
      .update(recurrences)
      .set({categoryId: moveToId})
      .where(inArray(recurrences.categoryId, family));
  }
  await db
    .update(upiPayees)
    .set({categoryId: moveToId})
    .where(inArray(upiPayees.categoryId, family));
  // subcategories first (FK parent), then the category itself
  await db
    .delete(categories)
    .where(and(inArray(categories.id, family), sql`${categories.id} != ${id}`));
  await db.delete(categories).where(eq(categories.id, id));
}

// ---- settings
export async function setSetting(
  db: AnyDb,
  key: string,
  value: string | null,
): Promise<void> {
  if (value === null) {
    await db.delete(settings).where(eq(settings.key, key));
    return;
  }
  await db
    .insert(settings)
    .values({key, value})
    .onConflictDoUpdate({target: settings.key, set: {value}});
}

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

/** Wipe all user data (Reset all data). */
export async function resetAll(db: AnyDb): Promise<void> {
  await db.delete(upiPayees);
  await db.delete(transactions);
  await db.delete(recurrences);
  await db.delete(categories);
  await db.delete(accounts);
  await db.delete(settings);
}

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

// ---- UPI payees

/** Remember which category a scanned UPI ID was paid under. */
export interface UpiPayeeMemory {
  name: string | null;
  categoryId: number | null;
  description: string | null;
  note: string | null;
}

/** Upserts what was last used for a UPI ID (blank description/note stored as null). */
export async function rememberUpiPayee(
  db: AnyDb,
  upiId: string,
  memory: UpiPayeeMemory,
): Promise<void> {
  const key = upiId.trim().toLowerCase();
  const now = new Date().toISOString();
  const set = {
    name: memory.name,
    categoryId: memory.categoryId,
    description: memory.description?.trim() || null,
    note: memory.note?.trim() || null,
    updatedAt: now,
  };
  await db
    .insert(upiPayees)
    .values({upiId: key, ...set})
    .onConflictDoUpdate({target: upiPayees.upiId, set});
}
