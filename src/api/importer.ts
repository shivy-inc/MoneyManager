import {Platform} from 'react-native';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import {
  errorCodes,
  isErrorWithCode,
  pick,
  types,
} from '@react-native-documents/picker';
import {open} from '@op-engineering/op-sqlite';
import {exportCsv} from '~/export/csv';
import {exportJson, parseJson} from '~/import/json';
import {
  ImportIssue,
  ImportSummary,
  MappedBundle,
  SqlExecutor,
  applyBundle,
  loadRealbyte,
  previewBundle,
  type ImportPreview,
} from '~/import/realbyte';
import {getDb, getSqlite} from '~/db/client';
import {AnyDb, loadAll, resetAll} from './repo';

export type FileKind = 'realbyte' | 'json';

export interface ParsedImport {
  kind: FileKind;
  fileName: string;
  size: number | null;
  bundle: MappedBundle | null;
  issues: ImportIssue[];
  exportedAt: string | null;
  summary: ImportSummary | null;
}

/** SqlExecutor over the app's op-sqlite connection. */
export function appExecutor(): SqlExecutor {
  const db = getSqlite();
  return {
    all: async (sql, params = []) =>
      (await db.execute(sql, params as never)).rows,
    run: async (sql, params = []) => db.execute(sql, params as never),
    transaction: async fn => {
      await db.execute('BEGIN');
      try {
        const out = await fn();
        await db.execute('COMMIT');
        return out;
      } catch (e) {
        await db.execute('ROLLBACK');
        throw e;
      }
    },
  };
}

const localPath = (uri: string) =>
  decodeURIComponent(uri.replace(/^file:\/\//, ''));

/** Let the user choose a Realbyte .sqlite/.mmbak or own .json file and parse it (no writes). */
export async function pickAndParse(): Promise<ParsedImport | null> {
  let picked;
  try {
    [picked] = await pick({
      type: [types.allFiles],
      mode: 'import',
      allowMultiSelection: false,
    });
  } catch (e) {
    if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
      return null;
    }
    throw e;
  }
  const path = localPath(picked.uri);
  const header = await RNFS.read(path, 16, 0, 'ascii');
  const base = {fileName: picked.name ?? 'file', size: picked.size ?? null};

  if (header.startsWith('SQLite format 3')) {
    const copyName = 'mm-import-source.sqlite';
    const copyPath = `${RNFS.CachesDirectoryPath}/${copyName}`;
    if (await RNFS.exists(copyPath)) {
      await RNFS.unlink(copyPath);
    }
    await RNFS.copyFile(path, copyPath);
    const src = open({
      name: copyName,
      location: RNFS.CachesDirectoryPath,
      readOnly: true,
      failOnCreate: true,
    });
    try {
      const has =
        src.executeSync(
          "select 1 as ok from sqlite_master where name = 'ZINOUTCOME'",
        ).rows.length > 0;
      if (!has) {
        return {
          ...base,
          kind: 'realbyte',
          bundle: null,
          exportedAt: null,
          summary: null,
          issues: [
            {
              level: 'error',
              code: 'not-realbyte',
              message: 'This database is not a Realbyte Money Manager file.',
            },
          ],
        };
      }
      const {bundle, summary} = loadRealbyte({
        all: <T>(sql: string) => src.executeSync(sql).rows as unknown as T[],
      });
      const hasErr = summary.issues.some(i => i.level === 'error');
      return {
        ...base,
        kind: 'realbyte',
        bundle: hasErr ? null : bundle,
        issues: summary.issues,
        exportedAt: null,
        summary,
      };
    } finally {
      src.close();
      await RNFS.unlink(copyPath).catch(() => {});
    }
  }
  const text = await RNFS.readFile(path, 'utf8');
  const parsed = parseJson(text);
  return {
    ...base,
    kind: 'json',
    bundle: parsed.bundle,
    issues: parsed.issues,
    exportedAt: parsed.exportedAt,
    summary: null,
  };
}

export const previewImport = (bundle: MappedBundle): Promise<ImportPreview> =>
  previewBundle(appExecutor(), bundle);

/** Full JSON snapshot of the current data (used for Undo). */
export async function snapshotJson(): Promise<string> {
  return exportJson(await loadAll(getDb() as unknown as AnyDb));
}

export async function mergeImport(bundle: MappedBundle) {
  return applyBundle(appExecutor(), bundle);
}

export async function replaceImport(bundle: MappedBundle) {
  await resetAll(getDb() as unknown as AnyDb);
  return applyBundle(appExecutor(), bundle);
}

/** Put the app back exactly as the snapshot was (Undo). */
export async function restoreSnapshot(json: string): Promise<void> {
  const parsed = parseJson(json);
  if (!parsed.bundle) {
    throw new Error('Snapshot could not be restored');
  }
  await replaceImport(parsed.bundle);
}

async function shareFile(
  name: string,
  contents: string,
  mime: string,
): Promise<void> {
  const path = `${RNFS.CachesDirectoryPath}/${name}`;
  await RNFS.writeFile(path, contents, 'utf8');
  try {
    await Share.open({
      url: Platform.OS === 'ios' ? `file://${path}` : path,
      type: mime,
      filename: name,
      failOnCancel: false,
    });
  } finally {
    await RNFS.unlink(path).catch(() => {});
  }
}

const stamp = () => new Date().toISOString().slice(0, 10);
export async function shareJsonBackup(): Promise<void> {
  const snap = await loadAll(getDb() as unknown as AnyDb);
  await shareFile(
    `money-manager-backup-${stamp()}.json`,
    exportJson(snap),
    'application/json',
  );
}
export async function shareCsv(): Promise<void> {
  const snap = await loadAll(getDb() as unknown as AnyDb);
  await shareFile(
    `money-manager-transactions-${stamp()}.csv`,
    exportCsv(snap),
    'text/csv',
  );
}
