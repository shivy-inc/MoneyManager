import type {Snapshot} from '~/api/repo';
import type {ImportIssue, MappedBundle} from './realbyte/types';

export const BACKUP_FORMAT = 'money-manager';
export const BACKUP_VERSION = 1;

/** Full own-format backup (every table) as pretty JSON. */
export function exportJson(s: Snapshot, now: Date = new Date()): string {
  return JSON.stringify(
    {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: now.toISOString(),
      settings: s.settings,
      accounts: s.accounts,
      categories: s.categories,
      transactions: s.transactions,
      recurrences: s.recurrences,
      upiPayees: s.upiPayees,
    },
    null,
    2,
  );
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null =>
  typeof v === 'string' && v !== '' ? v : null;

export interface ParsedBackup {
  bundle: MappedBundle | null;
  issues: ImportIssue[];
  exportedAt: string | null;
}

/** Parse + validate an own-format backup into the shared import bundle. */
export function parseJson(text: string): ParsedBackup {
  const issues: ImportIssue[] = [];
  const err = (code: string, message: string) =>
    issues.push({level: 'error', code, message});
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    err('json-parse', 'This file is not valid JSON.');
    return {bundle: null, issues, exportedAt: null};
  }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT) {
    err('json-format', 'This is not a Money Manager backup.');
    return {bundle: null, issues, exportedAt: null};
  }
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) {
    err('json-version', `Unsupported backup version ${String(raw.version)}.`);
    return {bundle: null, issues, exportedAt: null};
  }
  const list = (k: string): Obj[] => {
    const v = raw[k];
    if (!Array.isArray(v) || !v.every(isObj)) {
      err('json-shape', `"${k}" is missing or malformed.`);
      return [];
    }
    return v as Obj[];
  };
  const accounts = list('accounts');
  const categories = list('categories');
  const transactions = list('transactions');
  const recurrences = list('recurrences');
  if (issues.length) {
    return {bundle: null, issues, exportedAt: null};
  }
  const accRef = (id: unknown) => `a${String(id)}`;
  const catRef = (id: unknown) => `c${String(id)}`;
  const accIds = new Set(accounts.map(a => accRef(a.id)));
  const catIds = new Set(categories.map(c => catRef(c.id)));

  const bundle: MappedBundle = {
    accounts: accounts.map((a, i) => ({
      ref: accRef(a.id),
      sourceUid: str(a.sourceUid),
      name: String(a.name ?? `Account ${i + 1}`),
      kind: (['cash', 'bank', 'card', 'savings', 'other'].includes(
        String(a.kind),
      )
        ? a.kind
        : 'other') as 'cash',
      openingMinor: Number(a.openingMinor ?? 0),
      color: str(a.color) ?? '#7A7A82',
      sort: Number(a.sort ?? i),
    })),
    categories: categories.map((c, i) => ({
      ref: catRef(c.id),
      sourceUid: str(c.sourceUid),
      name: String(c.name ?? ''),
      type: c.type === 'income' ? 'income' : 'expense',
      parentUid:
        c.parentId === null || c.parentId === undefined
          ? null
          : catRef(c.parentId),
      icon: str(c.icon) ?? 'spark',
      color: str(c.color) ?? '#7A7A82',
      monthlyCapMinor:
        c.monthlyCapMinor === null || c.monthlyCapMinor === undefined
          ? null
          : Number(c.monthlyCapMinor),
      sort: Number(c.sort ?? i),
    })),
    transactions: transactions.map(t => ({
      sourceUid: str(t.sourceUid),
      type: (['expense', 'income', 'transfer'].includes(String(t.type))
        ? t.type
        : 'expense') as 'expense',
      amountMinor: Number(t.amountMinor),
      description: str(t.description),
      note: str(t.note),
      categoryUid:
        t.categoryId === null || t.categoryId === undefined
          ? null
          : catRef(t.categoryId),
      accountUid: accRef(t.accountId),
      toAccountUid:
        t.toAccountId === null || t.toAccountId === undefined
          ? null
          : accRef(t.toAccountId),
      occurredAt: String(t.occurredAt ?? `${String(t.day)}T12:00:00+00:00`),
      day: String(t.day),
      ...(str(t.currency) && Number.isFinite(Number(t.foreignAmountMinor))
        ? {
            currency: str(t.currency),
            foreignAmountMinor: Number(t.foreignAmountMinor),
          }
        : {}),
    })),
    recurrences: recurrences.map(r => ({
      sourceUid: str(r.sourceUid),
      type: (['expense', 'income', 'transfer'].includes(String(r.type))
        ? r.type
        : 'expense') as 'expense',
      amountMinor: Number(r.amountMinor),
      description: str(r.description),
      categoryUid:
        r.categoryId === null || r.categoryId === undefined
          ? null
          : catRef(r.categoryId),
      accountUid: accRef(r.accountId),
      toAccountUid:
        r.toAccountId === null || r.toAccountId === undefined
          ? null
          : accRef(r.toAccountId),
      every: Number(r.every ?? 1),
      nextDate: String(r.nextDate),
      endDate: str(r.endDate),
    })),
    upiPayees: (Array.isArray(raw.upiPayees) ? raw.upiPayees : [])
      .filter(isObj)
      .filter(p => str(p.upiId))
      .map(p => ({
        upiId: String(p.upiId),
        name: str(p.name),
        description: str(p.description),
        note: str(p.note),
        categoryUid:
          p.categoryId !== null &&
          p.categoryId !== undefined &&
          catIds.has(catRef(p.categoryId))
            ? catRef(p.categoryId)
            : null,
      })),
    settings: isObj(raw.settings)
      ? Object.fromEntries(
          Object.entries(raw.settings).map(([k, v]) => [k, String(v)]),
        )
      : {},
  };

  for (const t of bundle.transactions) {
    if (!accIds.has(t.accountUid)) {
      err('json-ref', `A transaction on ${t.day} refers to a missing account.`);
      break;
    }
    if (t.categoryUid && !catIds.has(t.categoryUid)) {
      err(
        'json-ref',
        `A transaction on ${t.day} refers to a missing category.`,
      );
      break;
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(t.day) ||
      !Number.isInteger(t.amountMinor) ||
      t.amountMinor < 0
    ) {
      err(
        'json-value',
        `A transaction has an invalid date or amount (${t.day}).`,
      );
      break;
    }
  }
  return {
    bundle: issues.length ? null : bundle,
    issues,
    exportedAt: str(raw.exportedAt),
  };
}
