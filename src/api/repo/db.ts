import type {BaseSQLiteDatabase} from 'drizzle-orm/sqlite-core';
import type * as schema from '~/db/schema';

// Works with both the sync (better-sqlite3, tests) and async (op-sqlite, app) drivers.
export type AnyDb = BaseSQLiteDatabase<'sync' | 'async', any, typeof schema>;
