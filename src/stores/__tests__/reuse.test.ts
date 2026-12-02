import {reuseRows, shallowEqual} from '../reuse';

const id = (r: {id: number}) => r.id;

describe('reuseRows', () => {
  it('returns the previous array when nothing changed', () => {
    const prev = [
      {id: 1, v: 'a'},
      {id: 2, v: 'b'},
    ];
    expect(
      reuseRows(
        prev,
        prev.map(r => ({...r})),
        id,
      ),
    ).toBe(prev);
  });

  it('keeps unchanged row objects and swaps in changed ones', () => {
    const prev = [
      {id: 1, v: 'a'},
      {id: 2, v: 'b'},
    ];
    const out = reuseRows(
      prev,
      [
        {id: 1, v: 'a'},
        {id: 2, v: 'B'},
      ],
      id,
    );
    expect(out).not.toBe(prev);
    expect(out[0]).toBe(prev[0]);
    expect(out[1]).toEqual({id: 2, v: 'B'});
  });

  it('detects inserts, deletes and reordering', () => {
    const prev = [
      {id: 1, v: 'a'},
      {id: 2, v: 'b'},
    ];
    expect(reuseRows(prev, [prev[1], prev[0]], id)).not.toBe(prev);
    expect(reuseRows(prev, [prev[0]], id)).toEqual([prev[0]]);
    expect(reuseRows(prev, [...prev, {id: 3, v: 'c'}], id)).toHaveLength(3);
  });

  it('shallowEqual compares one level', () => {
    expect(shallowEqual({a: 1}, {a: 1})).toBe(true);
    expect(shallowEqual({a: 1}, {a: 2})).toBe(false);
    expect(shallowEqual({a: 1}, {a: 1, b: 2})).toBe(false);
  });
});
