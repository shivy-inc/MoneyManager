import {formatMoney, parseAmount} from '..';
import {formatCompact} from '..';

describe('money (en-IN)', () => {
  it('formats with Indian grouping', () => {
    expect(formatMoney(12980000)).toBe('₹1,29,800.00');
    expect(formatMoney(0)).toBe('₹0.00');
    expect(formatMoney(99)).toBe('₹0.99');
    expect(formatMoney(100000000)).toBe('₹10,00,000.00');
    expect(formatMoney(123456789)).toBe('₹12,34,567.89');
  });
  it('handles signs and options', () => {
    expect(formatMoney(-15050)).toBe('−₹150.50');
    expect(formatMoney(15050, {signed: true})).toBe('+₹150.50');
    expect(formatMoney(15000, {symbol: false, trimZeros: true})).toBe('150');
  });
  it('parses input', () => {
    expect(parseAmount('1,299.5')).toBe(129950);
    expect(parseAmount('₹250')).toBe(25000);
    expect(parseAmount('.5')).toBe(50);
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('1.234')).toBeNull();
    expect(parseAmount('')).toBeNull();
  });
});

describe('formatCompact', () => {
  it('abbreviates in the Indian system', () => {
    expect(formatCompact(99900)).toBe('999');
    expect(formatCompact(125000)).toBe('1.3k');
    expect(formatCompact(12000000)).toBe('1.2L');
    expect(formatCompact(250000000)).toBe('25L');
    expect(formatCompact(2500000000)).toBe('2.5Cr');
  });
});
