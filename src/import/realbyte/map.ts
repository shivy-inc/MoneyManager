import {EXPENSE_PALETTE, INCOME_COLOR} from '~/constants/categoryStyle';
import type {
  AccountKind,
  ImportIssue,
  MappedAccount,
  MappedBundle,
  MappedCategory,
  MappedRecurrence,
  MappedTransaction,
  SourceData,
  SrcTx,
} from './types';

const CORE_DATA_EPOCH = 978307200; // 2001-01-01 in unix seconds
const IST_OFFSET_SEC = 19800; // Asia/Kolkata, UTC+05:30 (no DST)

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const uid = (v: string | number | null | undefined): string | null =>
  v === null || v === undefined || v === '' ? null : String(v);

/** Source rupees (float) → integer paise. */
export function toMinor(amount: number): number {
  return Math.round(amount * 100);
}

/** unix seconds → ISO string with +05:30 offset, plus local day. */
export function istParts(unixSec: number): {iso: string; day: string} {
  const d = new Date((Math.floor(unixSec) + IST_OFFSET_SEC) * 1000);
  const day = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(
    d.getUTCDate(),
  )}`;
  const time = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(
    d.getUTCSeconds(),
  )}`;
  return {iso: `${day}T${time}+05:30`, day};
}

/** Core Data seconds (since 2001) → ISO + local day. */
export function coreDataToIst(zdate: number) {
  return istParts(zdate + CORE_DATA_EPOCH);
}

const GROUP_KIND: Record<string, AccountKind> = {
  '11': 'cash',
  '1': 'bank',
  '2': 'card',
};
const KIND_COLOR: Record<AccountKind, string> = {
  cash: '#2FA36B',
  bank: '#3A72D4',
  card: '#8A5CD0',
  savings: '#E0A030',
  other: '#7A7A82',
};

export {INCOME_COLOR, EXPENSE_PALETTE};

const ICON_KEYWORDS: [RegExp, string][] = [
  [/food|dining|eat|restaurant|meal|grocer/i, 'food'],
  [/coffee|tea|cafe/i, 'coffee'],
  [/shop|cloth|apparel/i, 'bag'],
  [/transport|bus|metro|travel|taxi/i, 'bus'],
  [/car|vehicle|fuel|petrol/i, 'car'],
  [/home|house|rent|housing/i, 'home'],
  [/bill|utilit|electric|power|phone|internet/i, 'bolt'],
  [/health|medic|doctor|hospital|fitness/i, 'heart'],
  [/salary|bonus|allowance|income|interest/i, 'income'],
  [/cart/i, 'cart'],
];
export function defaultIcon(name: string, type: 'expense' | 'income'): string {
  for (const [re, icon] of ICON_KEYWORDS) {
    if (re.test(name)) {
      return icon;
    }
  }
  return type === 'income' ? 'brief' : 'spark';
}

export interface MapResult {
  bundle: MappedBundle;
  issues: ImportIssue[];
}

/** Core Data can hand numerics back as text; normalise before use. */
function normalise(src: SourceData): SourceData {
  const n = (v: unknown) => Number(v);
  return {
    ...src,
    categories: src.categories.map(c => ({
      ...c,
      ZDOTYPE: n(c.ZDOTYPE),
      ZSTATUS: c.ZSTATUS === null ? null : n(c.ZSTATUS),
      ZORDER: c.ZORDER === null ? null : n(c.ZORDER),
    })),
    transactions: src.transactions.map(t => ({
      ...t,
      ZDO_TYPE: n(t.ZDO_TYPE),
      ZDATE: n(t.ZDATE),
      ZAMOUNT: n(t.ZAMOUNT),
    })),
    repeats: src.repeats.map(r => ({
      ...r,
      ZDOTYPE: n(r.ZDOTYPE),
      ZREPEATTYPE: n(r.ZREPEATTYPE),
      ZNEXTDATE: n(r.ZNEXTDATE),
      ZENDDATE: r.ZENDDATE === null ? null : n(r.ZENDDATE),
      ZAMOUNTSUB: n(r.ZAMOUNTSUB),
    })),
    assets: src.assets.map(a => ({
      ...a,
      ZLEFTMONEY: a.ZLEFTMONEY === null ? null : n(a.ZLEFTMONEY),
    })),
    budgetAmounts: src.budgetAmounts.map(b => ({
      ...b,
      ZAMOUNT: n(b.ZAMOUNT),
    })),
  };
}

export function mapSource(raw: SourceData): MapResult {
  const src = normalise(raw);
  const issues: ImportIssue[] = [];
  const warn = (code: string, message: string) =>
    issues.push({level: 'warning', code, message});
  const err = (code: string, message: string) =>
    issues.push({level: 'error', code, message});

  // ---- accounts
  const accounts: MappedAccount[] = src.assets.map((a, i) => {
    const kind = GROUP_KIND[String(a.ZGROUPUID)] ?? 'other';
    return {
      ref: String(a.ZUID),
      sourceUid: String(a.ZUID),
      name: a.ZNICNAME?.trim() || `Account ${a.ZUID}`,
      kind,
      openingMinor: toMinor(a.ZLEFTMONEY ?? 0),
      color: KIND_COLOR[kind],
      sort: a.ZORDER ?? i,
    };
  });

  // ---- budgets → caps (key `<targetUid>_1_0_0_6`, plan §1.2)
  const budgetAmount = new Map(
    src.budgetAmounts.map(b => [String(b.ZBUDGETUID), b.ZAMOUNT]),
  );
  const caps = new Map<string, number>();
  for (const b of src.budgets) {
    const target = String(b.ZTARGETUID);
    const amt = budgetAmount.get(`${target}_1_0_0_6`);
    if (amt === undefined) {
      warn('budget-no-amount', `Budget for category ${target} has no amount`);
    } else {
      caps.set(target, toMinor(amt));
    }
  }

  // ---- categories (colour per top-level group; subs inherit)
  const topLevel = src.categories.filter(c => !(c.ZSTATUS === 2));
  const colorOf = new Map<string, string>();
  const iconOf = new Map<string, string>();
  let expenseIdx = 0;
  for (const c of topLevel) {
    const type = c.ZDOTYPE === 0 ? 'income' : 'expense';
    const color =
      type === 'income'
        ? INCOME_COLOR
        : EXPENSE_PALETTE[expenseIdx++ % EXPENSE_PALETTE.length];
    colorOf.set(String(c.ZUID), color);
    iconOf.set(String(c.ZUID), defaultIcon(c.ZNAME ?? '', type));
  }
  const catByUid = new Map(src.categories.map(c => [String(c.ZUID), c]));
  const categories: MappedCategory[] = src.categories.map((c, i) => {
    const type = c.ZDOTYPE === 0 ? 'income' : 'expense';
    const isSub = c.ZSTATUS === 2;
    const parentUid = isSub ? uid(c.ZPUID) : null;
    if (isSub && (!parentUid || !catByUid.has(parentUid))) {
      err('category-parent', `Subcategory ${c.ZUID} has unknown parent`);
    }
    const key = String(c.ZUID);
    return {
      ref: key,
      sourceUid: key,
      name: c.ZNAME?.trim() || key,
      type,
      parentUid,
      icon: (isSub ? iconOf.get(parentUid ?? '') : iconOf.get(key)) ?? 'spark',
      color:
        (isSub ? colorOf.get(parentUid ?? '') : colorOf.get(key)) ??
        EXPENSE_PALETTE[0],
      monthlyCapMinor: caps.get(key) ?? null,
      sort: c.ZORDER ?? i,
    };
  });
  for (const k of caps.keys()) {
    if (!catByUid.has(k)) {
      err('cap-category', `Budget target ${k} is not a category`);
    }
  }

  // ---- transactions
  const transactions: MappedTransaction[] = [];
  const transferLegs = new Map<string, SrcTx[]>();
  for (const t of src.transactions) {
    if (t.ZDO_TYPE === 0 || t.ZDO_TYPE === 1) {
      const {iso} = coreDataToIst(t.ZDATE);
      transactions.push({
        sourceUid: String(t.ZUID),
        type: t.ZDO_TYPE === 0 ? 'income' : 'expense',
        amountMinor: toMinor(t.ZAMOUNT),
        description: t.ZCONTENT?.trim() || null,
        note: t.ZMEMO?.trim() || null,
        categoryUid: uid(t.ZCATEGORYUID),
        accountUid: uid(t.ZASSETUID) ?? '',
        toAccountUid: null,
        occurredAt: iso,
        day: t.ZTXDATESTR,
      });
    } else if (t.ZDO_TYPE === 3 || t.ZDO_TYPE === 4) {
      const key = uid(t.ZTXUIDTRANS) ?? `solo:${t.ZUID}`;
      const legs = transferLegs.get(key) ?? [];
      legs.push(t);
      transferLegs.set(key, legs);
    } else {
      err(
        'tx-type',
        `Transaction ${t.ZUID} has unknown ZDO_TYPE ${t.ZDO_TYPE}`,
      );
    }
  }
  for (const [key, legs] of transferLegs) {
    const out = legs.find(l => l.ZDO_TYPE === 3);
    const inn = legs.find(l => l.ZDO_TYPE === 4);
    if (legs.length !== 2 || !out || !inn) {
      err(
        'transfer-unpaired',
        `Transfer ${key} has ${legs.length} leg(s); expected one out + one in`,
      );
    }
    const lead = out ?? legs[0];
    // type 3: ZASSETUID = from, ZTOASSETUID = to; a lone type 4 is the reverse
    const from = lead.ZDO_TYPE === 3 ? lead.ZASSETUID : lead.ZTOASSETUID;
    const to = lead.ZDO_TYPE === 3 ? lead.ZTOASSETUID : lead.ZASSETUID;
    const {iso} = coreDataToIst(lead.ZDATE);
    transactions.push({
      sourceUid: String(lead.ZUID),
      type: 'transfer',
      amountMinor: toMinor(lead.ZAMOUNT),
      description: lead.ZCONTENT?.trim() || null,
      note: lead.ZMEMO?.trim() || null,
      categoryUid: null,
      accountUid: uid(from) ?? '',
      toAccountUid: uid(to),
      occurredAt: iso,
      day: lead.ZTXDATESTR,
    });
  }
  transactions.sort((a, b) =>
    a.occurredAt < b.occurredAt ? -1 : a.occurredAt > b.occurredAt ? 1 : 0,
  );

  // ---- recurrences (dates are ms since 1970; 0 = no end)
  const recurrences: MappedRecurrence[] = [];
  for (const r of src.repeats) {
    if (r.ZREPEATTYPE !== 1) {
      err(
        'repeat-type',
        `Recurrence ${r.ZUID} has unsupported ZREPEATTYPE ${r.ZREPEATTYPE}`,
      );
    }
    recurrences.push({
      sourceUid: String(r.ZUID),
      type:
        r.ZDOTYPE === 0 ? 'income' : r.ZDOTYPE === 1 ? 'expense' : 'transfer',
      amountMinor: toMinor(r.ZAMOUNTSUB),
      description: r.ZPAYEE?.trim() || r.ZMEMO?.trim() || null,
      categoryUid: uid(r.ZCATEGORYUID),
      accountUid: uid(r.ZASSETUID) ?? '',
      toAccountUid: uid(r.ZTOASSETUID),
      every: 1,
      nextDate: istParts(r.ZNEXTDATE / 1000).day,
      endDate: r.ZENDDATE ? istParts(r.ZENDDATE / 1000).day : null,
    });
  }

  // ---- settings
  const etc = new Map(src.etc.map(e => [e.ZDATAYTYPEKEY, e.ZDATA]));
  const main =
    src.currencies.find(c => c.ZISMAINCURRENCY === 1) ?? src.currencies[0];
  const srcWeek = Number(etc.get('week_start_day') ?? 1);
  const settings: Record<string, string> = {
    currency: main?.ZISO || 'INR',
    monthStartDay: '1',
    // source: 1 = Sunday … 7 = Saturday → app: 0 = Sunday … 6 = Saturday
    weekStartDay: String((((srcWeek - 1) % 7) + 7) % 7),
    autocomplete: String(Number(etc.get('use_auto_complete') ?? 1)),
  };

  return {
    bundle: {accounts, categories, transactions, recurrences, settings},
    issues,
  };
}
