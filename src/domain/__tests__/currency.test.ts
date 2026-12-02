import {
  formatMoney,
  formatRate,
  getMainCurrency,
  parseRate,
  parseSubCurrencies,
  setMainCurrency,
  toMain,
} from '..';

describe('currencies', () => {
  afterEach(() => setMainCurrency('INR'));

  it('formats in the main currency by default, or the one asked for', () => {
    expect(formatMoney(12980000)).toBe('₹1,29,800.00');
    expect(formatMoney(12980000, {currency: 'USD'})).toBe('$129,800.00');
    expect(formatMoney(123456, {currency: 'JPY'})).toBe('JP¥1,235');
    expect(formatMoney(-5000, {currency: 'EUR'})).toBe('−€50.00');
    setMainCurrency('USD');
    expect(getMainCurrency()).toBe('USD');
    expect(formatMoney(1234567)).toBe('$12,345.67');
    expect(formatMoney(1000, {trimZeros: true})).toBe('$10');
  });

  it('reads sub currencies, dropping bad entries, duplicates and the main one', () => {
    const raw = JSON.stringify([
      {code: 'usd', rate: 83.5},
      {code: 'USD', rate: 80},
      {code: 'INR', rate: 1},
      {code: 'JPY', rate: '0.5695'},
      {code: 'EUR', rate: 0},
      {code: 'TOOLONG', rate: 2},
    ]);
    expect(parseSubCurrencies(raw, 'INR')).toEqual([
      {code: 'USD', rate: 83.5},
      {code: 'JPY', rate: 0.5695},
    ]);
    expect(parseSubCurrencies('not json', 'INR')).toEqual([]);
    expect(parseSubCurrencies(undefined, 'INR')).toEqual([]);
  });

  it('converts to the main currency to the nearest paisa', () => {
    expect(toMain(1000, 83.5)).toBe(83500); // $10 → ₹835
    expect(toMain(120000, 0.5695)).toBe(68340); // ¥1,200 → ₹683.40
    expect(toMain(1, 0.333)).toBe(0);
  });

  it('parses and prints rates', () => {
    expect(parseRate('83.25')).toBe(83.25);
    expect(parseRate('0.569512')).toBe(0.569512);
    expect(parseRate('0')).toBeNull();
    expect(parseRate('1.1234567')).toBeNull();
    expect(parseRate('abc')).toBeNull();
    expect(formatRate(83.5)).toBe('83.5');
    expect(formatRate(0.1 + 0.2)).toBe('0.3');
  });
});
