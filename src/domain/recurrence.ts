import {addMonths} from './periods';

export interface DueResult {
  /** Days on which a transaction must be created (oldest first). */
  dates: string[];
  /** New nextDate to store. */
  next: string;
}

/**
 * Monthly stepping with end-of-month clamping, anchored on the original day of month.
 * Creates every occurrence with date ≤ today (and ≤ endDate), then advances nextDate.
 */
export function dueOccurrences(
  nextDate: string,
  every: number,
  today: string,
  endDate: string | null = null,
  maxCatchUp = 366,
): DueResult {
  const anchor = Number(nextDate.slice(8, 10));
  const step = Math.max(1, every);
  const dates: string[] = [];
  let cur = nextDate;
  let i = 0;
  while (
    cur <= today &&
    (!endDate || cur <= endDate) &&
    dates.length < maxCatchUp
  ) {
    dates.push(cur);
    i++;
    cur = addMonths(nextDate, step * i, anchor);
  }
  return {dates, next: cur};
}
