/** Same keys with identical values (one level deep). */
export function shallowEqual(a: object, b: object): boolean {
  if (a === b) {
    return true;
  }
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) {
    return false;
  }
  const ra = a as Record<string, unknown>;
  const rb = b as Record<string, unknown>;
  return ka.every(k => ra[k] === rb[k]);
}

/**
 * Keep the previous objects for rows that didn't change, and the previous
 * array if nothing changed. Memoised components and hooks then skip work after
 * a reload that touched only a few rows.
 */
export function reuseRows<T extends object>(
  prev: T[],
  next: T[],
  key: (row: T) => string | number,
): T[] {
  const old = new Map(prev.map(r => [key(r), r]));
  let same = prev.length === next.length;
  const out = next.map((row, i) => {
    const before = old.get(key(row));
    const kept = before && shallowEqual(before, row) ? before : row;
    if (kept !== prev[i]) {
      same = false;
    }
    return kept;
  });
  return same ? prev : out;
}

/** Copy only `keys` from `state` (used with useShallow selectors). */
export function pick<S extends object, K extends keyof S>(
  state: S,
  keys: readonly K[],
): Pick<S, K> {
  const out = {} as Pick<S, K>;
  for (const k of keys) {
    out[k] = state[k];
  }
  return out;
}
