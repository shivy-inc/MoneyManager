import {
  DayRange,
  inPeriod,
  inRange,
  monthKey,
  monthPeriod,
  shiftMonth,
  shortMonth,
  weekRange,
  yearRange,
} from './periods';
import type {CatLite, TxLite} from './types';

export type CapStatus = 'none' | 'under' | 'near' | 'over';

/** under < 85%, near ≥ 85% (up to 100%), over > 100%. Integer maths, no float drift. */
export function capStatus(
  spentMinor: number,
  capMinor: number | null,
): CapStatus {
  if (!capMinor || capMinor <= 0) {
    return 'none';
  }
  if (spentMinor > capMinor) {
    return 'over';
  }
  return spentMinor * 100 >= capMinor * 85 ? 'near' : 'under';
}

export interface Totals {
  income: number;
  expense: number;
  net: number;
}
/** Transfers are excluded from income/expense totals. */
export function totals(txs: TxLite[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (t.type === 'income') {
      income += t.amountMinor;
    } else if (t.type === 'expense') {
      expense += t.amountMinor;
    }
  }
  return {income, expense, net: income - expense};
}

export function inMonth(
  txs: TxLite[],
  key: string,
  monthStartDay = 1,
): TxLite[] {
  return txs.filter(t => inPeriod(t.day, key, monthStartDay));
}

/** Top-level category id for any category (subcategories roll up to their parent). */
export function topLevelId(
  cats: Map<number, CatLite>,
  id: number | null,
): number | null {
  if (id === null) {
    return null;
  }
  const c = cats.get(id);
  if (!c) {
    return null;
  }
  return c.parentId ?? c.id;
}

export interface RollupChild {
  categoryId: number;
  name: string;
  totalMinor: number;
  count: number;
}
export interface RollupRow {
  categoryId: number;
  name: string;
  color: string | null;
  icon: string | null;
  totalMinor: number;
  count: number;
  share: number; // 0..1
  capMinor: number | null;
  status: CapStatus;
  /** capMinor − total (negative when over). null without cap. */
  leftMinor: number | null;
  children: RollupChild[];
}

export function categoryRollup(
  txs: TxLite[],
  cats: CatLite[],
  type: 'expense' | 'income',
): RollupRow[] {
  const byId = new Map(cats.map(c => [c.id, c]));
  const rows = new Map<number, RollupRow>();
  let grand = 0;
  for (const t of txs) {
    if (t.type !== type || t.categoryId === null) {
      continue;
    }
    const top = topLevelId(byId, t.categoryId);
    const topCat = top === null ? undefined : byId.get(top);
    if (top === null || !topCat) {
      continue;
    }
    grand += t.amountMinor;
    let row = rows.get(top);
    if (!row) {
      row = {
        categoryId: top,
        name: topCat.name,
        color: topCat.color,
        icon: topCat.icon,
        totalMinor: 0,
        count: 0,
        share: 0,
        capMinor: topCat.monthlyCapMinor,
        status: 'none',
        leftMinor: null,
        children: [],
      };
      rows.set(top, row);
    }
    row.totalMinor += t.amountMinor;
    row.count++;
    const own = byId.get(t.categoryId);
    if (own) {
      let ch = row.children.find(c => c.categoryId === own.id);
      if (!ch) {
        ch = {categoryId: own.id, name: own.name, totalMinor: 0, count: 0};
        row.children.push(ch);
      }
      ch.totalMinor += t.amountMinor;
      ch.count++;
    }
  }
  const out = [...rows.values()];
  for (const r of out) {
    r.share = grand ? r.totalMinor / grand : 0;
    r.status = capStatus(r.totalMinor, r.capMinor);
    r.leftMinor = r.capMinor ? r.capMinor - r.totalMinor : null;
    r.children.sort((a, b) => b.totalMinor - a.totalMinor);
  }
  return out.sort((a, b) => b.totalMinor - a.totalMinor);
}

export function dailyTotals(
  txs: TxLite[],
): Map<string, {income: number; expense: number}> {
  const m = new Map<string, {income: number; expense: number}>();
  for (const t of txs) {
    if (t.type === 'transfer') {
      continue;
    }
    const e = m.get(t.day) ?? {income: 0, expense: 0};
    if (t.type === 'income') {
      e.income += t.amountMinor;
    } else {
      e.expense += t.amountMinor;
    }
    m.set(t.day, e);
  }
  return m;
}

/** 12-month trend for a top-level category (includes its subcategories). */
export function monthlyTrend(
  txs: TxLite[],
  cats: CatLite[],
  topCategoryId: number,
  endKey: string,
  n = 12,
  monthStartDay = 1,
): {month: string; totalMinor: number}[] {
  const byId = new Map(cats.map(c => [c.id, c]));
  const out = Array.from({length: n}, (_, i) => ({
    month: shiftMonth(endKey, -(n - 1 - i)),
    totalMinor: 0,
  }));
  for (const t of txs) {
    if (
      t.type === 'transfer' ||
      topLevelId(byId, t.categoryId) !== topCategoryId
    ) {
      continue;
    }
    const slot = out.find(o => inPeriod(t.day, o.month, monthStartDay));
    if (slot) {
      slot.totalMinor += t.amountMinor;
    }
  }
  return out;
}

/** 12-month trend for exactly one category id (no roll-up), e.g. a subcategory. */
export function monthlyTrendExact(
  txs: TxLite[],
  categoryId: number,
  endKey: string,
  n = 12,
  monthStartDay = 1,
): {month: string; totalMinor: number}[] {
  const out = Array.from({length: n}, (_, i) => ({
    month: shiftMonth(endKey, -(n - 1 - i)),
    totalMinor: 0,
  }));
  for (const t of txs) {
    if (t.type === 'transfer' || t.categoryId !== categoryId) {
      continue;
    }
    const slot = out.find(o => inPeriod(t.day, o.month, monthStartDay));
    if (slot) {
      slot.totalMinor += t.amountMinor;
    }
  }
  return out;
}

export interface DayGroup {
  day: string;
  income: number;
  expense: number;
  items: TxLite[];
}
/** Newest day first; every day that has transactions is listed. */
export function groupByDay(txs: TxLite[]): DayGroup[] {
  const map = new Map<string, DayGroup>();
  for (const t of txs) {
    let g = map.get(t.day);
    if (!g) {
      g = {day: t.day, income: 0, expense: 0, items: []};
      map.set(t.day, g);
    }
    g.items.push(t);
    if (t.type === 'income') {
      g.income += t.amountMinor;
    } else if (t.type === 'expense') {
      g.expense += t.amountMinor;
    }
  }
  return [...map.values()].sort((a, b) =>
    a.day < b.day ? 1 : a.day > b.day ? -1 : 0,
  );
}

export type TrendMode = 'week' | 'month' | 'year';
export interface TrendBucket {
  /** Unique key of the bucket (range start). */
  month: string;
  label: string;
  range: DayRange;
  totalMinor: number;
}

/**
 * Trend of one category over the last `n` weeks / months / years ending at `endDay`.
 * `exact` = only that category id; otherwise subcategories roll up into the top-level id.
 */
export function trendSeries(
  txs: TxLite[],
  cats: CatLite[],
  categoryId: number,
  exact: boolean,
  mode: TrendMode,
  endDay: string,
  n: number,
  weekStartDay = 0,
  monthStartDay = 1,
): TrendBucket[] {
  const byId = new Map(cats.map(c => [c.id, c]));
  const match = txs.filter(
    t =>
      t.type !== 'transfer' &&
      (exact
        ? t.categoryId === categoryId
        : topLevelId(byId, t.categoryId) === categoryId),
  );
  return Array.from({length: n}, (_, i) => {
    const off = -(n - 1 - i);
    let range: DayRange;
    let label: string;
    if (mode === 'week') {
      range = weekRange(endDay, weekStartDay, off);
      label = `${Number(range.start.slice(8))} ${shortMonth(
        range.start.slice(0, 7),
      )}`;
    } else if (mode === 'year') {
      range = yearRange(endDay, off);
      label = range.start.slice(0, 4);
    } else {
      const key = shiftMonth(monthKey(endDay), off);
      range = monthPeriod(key, monthStartDay);
      label = shortMonth(key);
    }
    let total = 0;
    for (const t of match) {
      if (inRange(t.day, range)) {
        total += t.amountMinor;
      }
    }
    return {month: range.start, label, range, totalMinor: total};
  });
}
