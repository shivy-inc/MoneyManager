import type {MappedBundle, MappedCategory, MappedTransaction} from './types';

type Row = Record<string, unknown>;
/** Minimal SQL executor (sync or async) over the app database. */
export interface SqlExecutor {
  all(sql: string, params?: unknown[]): Row[] | Promise<Row[]>;
  run(sql: string, params?: unknown[]): unknown;
  /** Run `fn` atomically. */
  transaction<T>(fn: () => Promise<T>): Promise<T>;
}

export interface Counts {
  accounts: number;
  categories: number;
  transactions: number;
  recurrences: number;
}
export interface ApplyResult {
  added: Counts;
  skipped: Counts;
}

const lc = (s: string | null | undefined) => (s ?? '').trim().toLowerCase();
/** Day + amount + description (+ type) fallback key for rows without a matching sourceUid. */
export const txFallbackKey = (t: {
  day: string;
  amountMinor: number;
  description: string | null;
  type: string;
}) => `${t.day}|${t.amountMinor}|${lc(t.description)}|${t.type}`;

async function lastId(db: SqlExecutor): Promise<number> {
  const rows = await db.all('select last_insert_rowid() as id');
  return Number(rows[0].id);
}

interface Existing {
  accountByUid: Map<string, number>;
  accountByName: Map<string, number>;
  categoryByUid: Map<string, number>;
  categoryByKey: Map<string, number>;
  txUids: Set<string>;
  /** How many existing rows share each day+amount+description key (identical rows are legitimate). */
  txKeys: Map<string, number>;
  recUids: Set<string>;
}

async function loadExisting(db: SqlExecutor): Promise<Existing> {
  const accs = await db.all('select id, name, source_uid from accounts');
  const cats = await db.all(
    'select id, name, type, parent_id, source_uid from categories',
  );
  const catName = new Map(cats.map(c => [Number(c.id), lc(String(c.name))]));
  const txs = await db.all(
    'select source_uid, day, amount_minor, description, type from transactions',
  );
  const recs = await db.all(
    'select source_uid from recurrences where source_uid is not null',
  );
  const ex: Existing = {
    accountByUid: new Map(),
    accountByName: new Map(),
    categoryByUid: new Map(),
    categoryByKey: new Map(),
    txUids: new Set(),
    txKeys: new Map(),
    recUids: new Set(recs.map(r => String(r.source_uid))),
  };
  for (const a of accs) {
    if (a.source_uid) {
      ex.accountByUid.set(String(a.source_uid), Number(a.id));
    }
    ex.accountByName.set(lc(String(a.name)), Number(a.id));
  }
  for (const c of cats) {
    if (c.source_uid) {
      ex.categoryByUid.set(String(c.source_uid), Number(c.id));
    }
    const parent = c.parent_id ? catName.get(Number(c.parent_id)) ?? '' : '';
    ex.categoryByKey.set(
      `${c.type}|${parent}|${lc(String(c.name))}`,
      Number(c.id),
    );
  }
  for (const t of txs) {
    if (t.source_uid) {
      ex.txUids.add(String(t.source_uid));
    }
    const k = txFallbackKey({
      day: String(t.day),
      amountMinor: Number(t.amount_minor),
      description: (t.description as string | null) ?? null,
      type: String(t.type),
    });
    ex.txKeys.set(k, (ex.txKeys.get(k) ?? 0) + 1);
  }
  return ex;
}

/** Each incoming row consumes at most one existing row: uid match first, then day+amount+description. */
function consumeDuplicate(t: MappedTransaction, ex: Existing): boolean {
  const key = txFallbackKey(t);
  const left = ex.txKeys.get(key) ?? 0;
  if (t.sourceUid && ex.txUids.has(t.sourceUid)) {
    if (left > 0) {
      ex.txKeys.set(key, left - 1);
    }
    return true;
  }
  if (left > 0) {
    ex.txKeys.set(key, left - 1);
    return true;
  }
  return false;
}

export interface ImportPreview {
  incoming: Counts;
  newTransactions: number;
  duplicateTransactions: number;
}

/** What importing `bundle` into the current DB would do: transactions new vs duplicate. */
export async function previewBundle(
  db: SqlExecutor,
  bundle: MappedBundle,
): Promise<ImportPreview> {
  const ex = await loadExisting(db);
  let dup = 0;
  for (const t of bundle.transactions) {
    if (consumeDuplicate(t, ex)) {
      dup++;
    }
  }
  return {
    incoming: {
      accounts: bundle.accounts.length,
      categories: bundle.categories.length,
      transactions: bundle.transactions.length,
      recurrences: bundle.recurrences.length,
    },
    newTransactions: bundle.transactions.length - dup,
    duplicateTransactions: dup,
  };
}

const catKeyOf = (c: MappedCategory, byRef: Map<string, MappedCategory>) =>
  `${c.type}|${c.parentUid ? lc(byRef.get(c.parentUid)?.name) : ''}|${lc(
    c.name,
  )}`;

/**
 * Idempotent merge. Accounts/categories match by sourceUid then by name; transactions by
 * sourceUid then day+amount+description. Existing rows are never overwritten.
 */
export async function applyBundle(
  db: SqlExecutor,
  bundle: MappedBundle,
): Promise<ApplyResult> {
  return db.transaction(async () => {
    const result: ApplyResult = {
      added: {accounts: 0, categories: 0, transactions: 0, recurrences: 0},
      skipped: {accounts: 0, categories: 0, transactions: 0, recurrences: 0},
    };
    const ex = await loadExisting(db);

    const accountIds = new Map<string, number>(); // bundle ref -> db id
    for (const a of bundle.accounts) {
      const found =
        (a.sourceUid ? ex.accountByUid.get(a.sourceUid) : undefined) ??
        ex.accountByName.get(lc(a.name));
      if (found !== undefined) {
        accountIds.set(a.ref, found);
        result.skipped.accounts++;
        continue;
      }
      await db.run(
        `insert into accounts (name, kind, opening_minor, color, sort, archived, source_uid)
         values (?, ?, ?, ?, ?, 0, ?)`,
        [a.name, a.kind, a.openingMinor, a.color, a.sort, a.sourceUid],
      );
      const id = await lastId(db);
      accountIds.set(a.ref, id);
      ex.accountByName.set(lc(a.name), id);
      result.added.accounts++;
    }

    const byRef = new Map(bundle.categories.map(c => [c.ref, c]));
    const categoryIds = new Map<string, number>();
    const ordered = [
      ...bundle.categories.filter(c => !c.parentUid),
      ...bundle.categories.filter(c => c.parentUid),
    ];
    for (const c of ordered) {
      const key = catKeyOf(c, byRef);
      const found =
        (c.sourceUid ? ex.categoryByUid.get(c.sourceUid) : undefined) ??
        ex.categoryByKey.get(key);
      if (found !== undefined) {
        categoryIds.set(c.ref, found);
        result.skipped.categories++;
        continue;
      }
      const parentId = c.parentUid
        ? categoryIds.get(c.parentUid) ?? null
        : null;
      await db.run(
        `insert into categories (name, type, parent_id, icon, color, monthly_cap_minor, sort, source_uid)
         values (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          c.name,
          c.type,
          parentId,
          c.icon,
          c.color,
          c.monthlyCapMinor,
          c.sort,
          c.sourceUid,
        ],
      );
      const id = await lastId(db);
      categoryIds.set(c.ref, id);
      ex.categoryByKey.set(key, id);
      result.added.categories++;
    }

    for (const r of bundle.recurrences) {
      if (r.sourceUid && ex.recUids.has(r.sourceUid)) {
        result.skipped.recurrences++;
        continue;
      }
      await db.run(
        `insert into recurrences (type, amount_minor, description, category_id, account_id, to_account_id, every, next_date, end_date, source_uid)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          r.type,
          r.amountMinor,
          r.description,
          r.categoryUid ? categoryIds.get(r.categoryUid) ?? null : null,
          accountIds.get(r.accountUid),
          r.toAccountUid ? accountIds.get(r.toAccountUid) ?? null : null,
          r.every,
          r.nextDate,
          r.endDate,
          r.sourceUid,
        ],
      );
      result.added.recurrences++;
    }

    for (const t of bundle.transactions) {
      if (consumeDuplicate(t, ex)) {
        result.skipped.transactions++;
        continue;
      }
      await db.run(
        `insert into transactions (type, amount_minor, description, note, category_id, account_id, to_account_id, occurred_at, day, source_uid, currency, foreign_amount_minor)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.type,
          t.amountMinor,
          t.description,
          t.note,
          t.categoryUid ? categoryIds.get(t.categoryUid) ?? null : null,
          accountIds.get(t.accountUid),
          t.toAccountUid ? accountIds.get(t.toAccountUid) ?? null : null,
          t.occurredAt,
          t.day,
          t.sourceUid,
          t.currency ?? null,
          t.foreignAmountMinor ?? null,
        ],
      );
      result.added.transactions++;
    }

    for (const p of bundle.upiPayees ?? []) {
      await db.run(
        'insert or ignore into upi_payees (upi_id, name, category_id, description, note) values (?, ?, ?, ?, ?)',
        [
          p.upiId.trim().toLowerCase(),
          p.name,
          p.categoryUid ? categoryIds.get(p.categoryUid) ?? null : null,
          p.description ?? null,
          p.note ?? null,
        ],
      );
    }

    for (const [key, value] of Object.entries(bundle.settings)) {
      await db.run(
        'insert or ignore into settings (key, value) values (?, ?)',
        [key, value],
      );
    }
    return result;
  });
}
