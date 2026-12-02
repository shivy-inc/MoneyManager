import fs from 'fs';
import os from 'os';
import path from 'path';
import Database from 'better-sqlite3';
import {drizzle} from 'drizzle-orm/better-sqlite3';
import {migrate} from 'drizzle-orm/better-sqlite3/migrator';
import type {SqlExecutor} from '~/import/realbyte/apply';
import type {SourceDb} from '~/import/realbyte/types';

export const MIGRATIONS_DIR = path.join(
  __dirname,
  '..',
  'src',
  'db',
  'migrations',
);

/** Copy the source to a temp dir (never touch the original) and open it read-only. */
export function openSourceCopy(sourcePath: string): {
  db: SourceDb;
  raw: Database.Database;
  close: () => void;
} {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-src-'));
  const copy = path.join(dir, 'source.sqlite');
  fs.copyFileSync(sourcePath, copy);
  for (const ext of ['-wal', '-shm']) {
    if (fs.existsSync(sourcePath + ext)) {
      fs.copyFileSync(sourcePath + ext, copy + ext);
    }
  }
  const raw = new Database(copy, {readonly: true});
  return {
    raw,
    db: {all: <T>(sql: string) => raw.prepare(sql).all() as T[]},
    close: () => {
      raw.close();
      fs.rmSync(dir, {recursive: true, force: true});
    },
  };
}

export function applyMigrations(db: Database.Database): void {
  const journal = JSON.parse(
    fs.readFileSync(path.join(MIGRATIONS_DIR, 'meta', '_journal.json'), 'utf8'),
  ) as {entries: {tag: string}[]};
  for (const e of journal.entries) {
    const sqlText = fs.readFileSync(
      path.join(MIGRATIONS_DIR, `${e.tag}.sql`),
      'utf8',
    );
    for (const stmt of sqlText.split('--> statement-breakpoint')) {
      if (stmt.trim()) {
        db.exec(stmt);
      }
    }
  }
}

export function sqlExecutor(db: Database.Database): SqlExecutor {
  return {
    all: (sql, params = []) =>
      db.prepare(sql).all(...params) as Record<string, unknown>[],
    run: (sql, params = []) => db.prepare(sql).run(...params),
    transaction: async fn => {
      db.exec('begin');
      try {
        const out = await fn();
        db.exec('commit');
        return out;
      } catch (e) {
        db.exec('rollback');
        throw e;
      }
    },
  };
}

/** Open/create an app DB file with the same migrations table the app's drizzle migrator uses. */
export function newAppDb(file: string): Database.Database {
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  migrate(drizzle(db), {migrationsFolder: MIGRATIONS_DIR});
  return db;
}
