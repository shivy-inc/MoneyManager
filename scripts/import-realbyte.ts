/**
 * Build a seed app database from a Realbyte Money Manager store.
 *   node scripts/run.js scripts/import-realbyte.ts <source.sqlite|.mmbak> [out.sqlite]
 * The source is copied to a temp dir and opened read-only. Output defaults to
 * ./seed/app.sqlite (git-ignored). Re-running against an existing output adds 0 rows.
 */
import fs from 'fs';
import path from 'path';
import {applyBundle, hasErrors, loadRealbyte} from '~/import/realbyte';
import {newAppDb, openSourceCopy, sqlExecutor} from './nodeAdapters';

async function main(): Promise<void> {
  const [sourceArg, outArg] = process.argv.slice(2);
  if (!sourceArg) {
    console.error('usage: import-realbyte <source.sqlite|.mmbak> [out.sqlite]');
    process.exit(2);
  }
  const source = path.resolve(sourceArg.replace(/^~/, process.env.HOME ?? '~'));
  const out = path.resolve(outArg ?? 'seed/app.sqlite');
  fs.mkdirSync(path.dirname(out), {recursive: true});

  const src = openSourceCopy(source);
  try {
    const {bundle, summary} = loadRealbyte(src.db);
    console.log('Preview:', JSON.stringify({...summary, issues: undefined}));
    for (const i of summary.issues) {
      console.log(`  [${i.level}] ${i.code}: ${i.message}`);
    }
    if (hasErrors(summary)) {
      console.error('Import aborted: validation errors.');
      process.exitCode = 1;
      return;
    }
    const db = newAppDb(out);
    const result = await applyBundle(sqlExecutor(db), bundle);
    db.close();
    console.log('Added:', JSON.stringify(result.added));
    console.log('Skipped (already present):', JSON.stringify(result.skipped));
    console.log('Seed database:', out);
  } finally {
    src.close();
  }
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
