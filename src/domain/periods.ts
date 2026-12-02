/** All date maths on 'YYYY-MM-DD' strings via UTC, so device time zone never shifts a day. */
const pad = (n: number) => String(n).padStart(2, '0');

export function toDate(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function fromDate(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(
    d.getUTCDate(),
  )}`;
}
export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
export function addDays(day: string, n: number): string {
  const d = toDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return fromDate(d);
}
/** Add months, clamping to the end of a shorter month (Jan 31 + 1 → Feb 28/29). */
export function addMonths(day: string, n: number, anchorDay?: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${pad(nm)}-${pad(
    Math.min(anchorDay ?? d, daysInMonth(ny, nm)),
  )}`;
}
/** Local device date as YYYY-MM-DD. */
export function todayLocal(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}`;
}
export const monthKey = (day: string): string => day.slice(0, 7);
export function shiftMonth(key: string, n: number): string {
  return monthKey(addMonths(`${key}-01`, n));
}
export function weekday(day: string): number {
  return toDate(day).getUTCDay(); // 0 = Sunday
}

/**
 * Period of a month label. With monthStartDay = 1 it is the calendar month. With
 * e.g. 25, "2026-08" runs 2026-08-25 … 2026-09-24 (label = month the period starts in).
 */
export function monthPeriod(
  key: string,
  monthStartDay = 1,
): {start: string; end: string} {
  const [y, m] = key.split('-').map(Number);
  const startD = Math.min(monthStartDay, daysInMonth(y, m));
  const start = `${key}-${pad(startD)}`;
  if (monthStartDay <= 1) {
    return {start, end: `${key}-${pad(daysInMonth(y, m))}`};
  }
  const next = shiftMonth(key, 1);
  const [ny, nm] = next.split('-').map(Number);
  const nextStart = `${next}-${pad(
    Math.min(monthStartDay, daysInMonth(ny, nm)),
  )}`;
  return {start, end: addDays(nextStart, -1)};
}
/** Which month label a day belongs to. */
export function periodKeyForDay(day: string, monthStartDay = 1): string {
  const d = Number(day.slice(8, 10));
  return d >= monthStartDay ? monthKey(day) : shiftMonth(monthKey(day), -1);
}
export function inPeriod(day: string, key: string, monthStartDay = 1): boolean {
  const {start, end} = monthPeriod(key, monthStartDay);
  return day >= start && day <= end;
}

/** First day of the week containing `day` (weekStartDay: 0 = Sunday … 6 = Saturday). */
export function weekStart(day: string, weekStartDay = 0): string {
  const diff = (weekday(day) - weekStartDay + 7) % 7;
  return addDays(day, -diff);
}
const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function weekdayLabels(weekStartDay = 0): string[] {
  return Array.from({length: 7}, (_, i) => NAMES[(weekStartDay + i) % 7]);
}

export interface GridCell {
  day: string;
  inMonth: boolean;
}
/** 6×7 calendar grid for a calendar month, honouring the week start day. */
export function calendarGrid(key: string, weekStartDay = 0): GridCell[][] {
  const first = `${key}-01`;
  const start = weekStart(first, weekStartDay);
  const rows: GridCell[][] = [];
  for (let r = 0; r < 6; r++) {
    const row: GridCell[] = [];
    for (let c = 0; c < 7; c++) {
      const day = addDays(start, r * 7 + c);
      row.push({day, inMonth: monthKey(day) === key});
    }
    rows.push(row);
  }
  return rows;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export function monthLabel(key: string, short = false): string {
  const [y, m] = key.split('-').map(Number);
  const name = MONTHS[m - 1];
  return short ? `${name.slice(0, 3)} ${y}` : `${name} ${y}`;
}
export const shortMonth = (key: string): string =>
  MONTHS[Number(key.slice(5, 7)) - 1].slice(0, 3);

export function dayLabel(day: string): string {
  const d = toDate(day);
  return `${NAMES[d.getUTCDay()]} · ${MONTHS[d.getUTCMonth()].slice(
    0,
    3,
  )} ${d.getUTCDate()}`;
}
export function longDayLabel(day: string): string {
  const d = toDate(day);
  return `${NAMES[d.getUTCDay()]}, ${d.getUTCDate()} ${
    MONTHS[d.getUTCMonth()]
  } ${d.getUTCFullYear()}`;
}

export type StatsMode = 'week' | 'month' | 'year' | 'custom';
export interface DayRange {
  start: string;
  end: string;
}
export const inRange = (day: string, r: DayRange): boolean =>
  day >= r.start && day <= r.end;

/** Week (per week start day) containing `anchor`, shifted by `offset` weeks. */
export function weekRange(
  anchor: string,
  weekStartDay: number,
  offset = 0,
): DayRange {
  const start = addDays(weekStart(anchor, weekStartDay), 7 * offset);
  return {start, end: addDays(start, 6)};
}
/** Calendar year containing `anchor`, shifted by `offset` years. */
export function yearRange(anchor: string, offset = 0): DayRange {
  const y = Number(anchor.slice(0, 4)) + offset;
  return {start: `${y}-01-01`, end: `${y}-12-31`};
}
export function rangeLabel(r: DayRange, mode: StatsMode): string {
  if (mode === 'year') {
    return r.start.slice(0, 4);
  }
  const f = (d: string) => `${Number(d.slice(8))} ${shortMonth(d.slice(0, 7))}`;
  const sameYear = r.start.slice(0, 4) === r.end.slice(0, 4);
  return `${f(r.start)}${sameYear ? '' : ` ${r.start.slice(0, 4)}`} – ${f(
    r.end,
  )} ${r.end.slice(0, 4)}`;
}
/** Range of equal length immediately before `r` (for custom comparison). */
export function previousRange(r: DayRange): DayRange {
  const len =
    Math.round(
      (toDate(r.end).getTime() - toDate(r.start).getTime()) / 86400000,
    ) + 1;
  return {start: addDays(r.start, -len), end: addDays(r.start, -1)};
}
