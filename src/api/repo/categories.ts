import {and, eq, inArray, sql} from 'drizzle-orm';
import {categories, transactions, recurrences, upiPayees} from '~/db/schema';
import type {AnyDb} from './db';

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
