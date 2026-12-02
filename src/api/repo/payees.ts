import {upiPayees} from '~/db/schema';
import type {AnyDb} from './db';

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
