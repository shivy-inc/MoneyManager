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
import {topLevelId} from './stats';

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
