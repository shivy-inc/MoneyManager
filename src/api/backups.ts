import RNFS from 'react-native-fs';
import Share, {Social} from 'react-native-share';
import {exportJson} from '~/import/json';
import {getDb} from '~/db/client';
import {AnyDb, loadAll} from './repo';
import {restoreSnapshot} from './importer';

/** On-device backups: JSON snapshots in Documents/backups (removed if the app is deleted). */
const DIR = `${RNFS.DocumentDirectoryPath}/backups`;

export interface DeviceBackup {
  name: string;
  path: string;
  size: number;
  createdAt: Date;
}

const pad = (n: number) => String(n).padStart(2, '0');
function fileName(d = new Date()): string {
  return (
    `money-manager-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate(),
    )}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.json`
  );
}

export async function listBackups(): Promise<DeviceBackup[]> {
  if (!(await RNFS.exists(DIR))) {
    return [];
  }
  const items = await RNFS.readDir(DIR);
  return items
    .filter(i => i.isFile() && i.name.endsWith('.json'))
    .map(i => ({
      name: i.name,
      path: i.path,
      size: Number(i.size),
      createdAt: i.mtime ?? new Date(0),
    }))
    .sort((a, b) => b.name.localeCompare(a.name));
}

export async function createBackup(): Promise<DeviceBackup> {
  await RNFS.mkdir(DIR);
  const name = fileName();
  const path = `${DIR}/${name}`;
  const json = exportJson(await loadAll(getDb() as unknown as AnyDb));
  await RNFS.writeFile(path, json, 'utf8');
  return {name, path, size: json.length, createdAt: new Date()};
}

export async function restoreBackup(b: DeviceBackup): Promise<void> {
  await restoreSnapshot(await RNFS.readFile(b.path, 'utf8'));
}

export const deleteBackup = (b: DeviceBackup) => RNFS.unlink(b.path);

/**
 * Opens the Mail composer with the backup attached. Falls back to the share
 * sheet when Mail has no account set up.
 */
export async function emailBackup(b: DeviceBackup): Promise<void> {
  const url = `file://${b.path}`;
  const base = b.name.replace(/\.json$/, '');
  try {
    await Share.shareSingle({
      social: Social.Email,
      subject: `Money Manager backup ${b.createdAt.toDateString()}`,
      message:
        'Money Manager backup attached. To restore: save the file, then open More › Backup › Restore from a file.',
      email: '',
      urls: [url],
      type: 'application/json',
      filename: base,
    });
  } catch {
    await Share.open({
      url,
      type: 'application/json',
      filename: b.name,
      failOnCancel: false,
    });
  }
}
