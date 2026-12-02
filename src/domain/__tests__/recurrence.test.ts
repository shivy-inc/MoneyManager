import {dueOccurrences, addMonths} from '..';

describe('recurrence stepping', () => {
  it('creates nothing when not due', () => {
    expect(dueOccurrences('2026-09-10', 1, '2026-08-31')).toEqual({
      dates: [],
      next: '2026-09-10',
    });
  });
  it('catches up on missed months then advances', () => {
    const r = dueOccurrences('2026-06-15', 1, '2026-08-20');
    expect(r.dates).toEqual(['2026-06-15', '2026-07-15', '2026-08-15']);
    expect(r.next).toBe('2026-09-15');
  });
  it('clamps to month end but keeps the anchor day', () => {
    const r = dueOccurrences('2026-01-31', 1, '2026-04-30');
    expect(r.dates).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ]);
    expect(r.next).toBe('2026-05-31');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });
  it('stops at the end date', () => {
    const r = dueOccurrences('2026-06-15', 1, '2026-12-01', '2026-07-31');
    expect(r.dates).toEqual(['2026-06-15', '2026-07-15']);
    expect(r.next).toBe('2026-08-15');
  });
  it('supports every N months', () => {
    expect(dueOccurrences('2026-01-01', 3, '2026-07-01').dates).toEqual([
      '2026-01-01',
      '2026-04-01',
      '2026-07-01',
    ]);
  });
});
