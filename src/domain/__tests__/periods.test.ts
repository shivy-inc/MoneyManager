import {
  calendarGrid,
  monthPeriod,
  periodKeyForDay,
  weekStart,
  weekdayLabels,
} from '..';
import {previousRange, rangeLabel, weekRange, yearRange} from '..';

describe('periods', () => {
  it('month period with start day 1 and 25', () => {
    expect(monthPeriod('2026-02', 1)).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    });
    expect(monthPeriod('2026-08', 25)).toEqual({
      start: '2026-08-25',
      end: '2026-09-24',
    });
    expect(monthPeriod('2026-12', 25)).toEqual({
      start: '2026-12-25',
      end: '2027-01-24',
    });
  });
  it('maps a day to its period key', () => {
    expect(periodKeyForDay('2026-09-10', 25)).toBe('2026-08');
    expect(periodKeyForDay('2026-09-25', 25)).toBe('2026-09');
    expect(periodKeyForDay('2026-01-03', 1)).toBe('2026-01');
  });
  it('week start Sunday vs Monday', () => {
    // 2026-08-12 is a Wednesday
    expect(weekStart('2026-08-12', 0)).toBe('2026-08-09');
    expect(weekStart('2026-08-12', 1)).toBe('2026-08-10');
    expect(weekdayLabels(0)[0]).toBe('Sun');
    expect(weekdayLabels(1)[0]).toBe('Mon');
  });
  it('calendar grid is 6x7 and starts on the week start day', () => {
    const g = calendarGrid('2026-08', 0);
    expect(g).toHaveLength(6);
    expect(g.every(r => r.length === 7)).toBe(true);
    expect(g[0][0].day).toBe('2026-07-26'); // Aug 1 2026 is a Saturday
    expect(g[0][6]).toEqual({day: '2026-08-01', inMonth: true});
    expect(calendarGrid('2026-08', 1)[0][0].day).toBe('2026-07-27');
  });
});

describe('stats ranges', () => {
  it('weeks follow the week start day and shift by offset', () => {
    expect(weekRange('2026-08-12', 0)).toEqual({
      start: '2026-08-09',
      end: '2026-08-15',
    });
    expect(weekRange('2026-08-12', 1, -1)).toEqual({
      start: '2026-08-03',
      end: '2026-08-09',
    });
  });
  it('years and previous custom range', () => {
    expect(yearRange('2026-08-12', -1)).toEqual({
      start: '2025-01-01',
      end: '2025-12-31',
    });
    expect(previousRange({start: '2026-08-10', end: '2026-08-16'})).toEqual({
      start: '2026-08-03',
      end: '2026-08-09',
    });
  });
  it('labels', () => {
    expect(rangeLabel({start: '2026-08-09', end: '2026-08-15'}, 'week')).toBe(
      '9 Aug – 15 Aug 2026',
    );
    expect(rangeLabel({start: '2026-01-01', end: '2026-12-31'}, 'year')).toBe(
      '2026',
    );
  });
});
