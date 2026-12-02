import {eq} from 'drizzle-orm';
import {settings} from '~/db/schema';
import type {AnyDb} from './db';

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
