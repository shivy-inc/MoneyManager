import {evaluateAmount, hasOperator, pressKey, PadKey} from '../calc';

const type = (keys: PadKey[], start = '') => keys.reduce(pressKey, start);

describe('amount keypad', () => {
  it('evaluates with normal precedence, to the paisa', () => {
    expect(evaluateAmount('120')).toBe(12000);
    expect(evaluateAmount('120+35.5')).toBe(15550);
    expect(evaluateAmount('100+20×3')).toBe(16000);
    expect(evaluateAmount('100÷3')).toBe(3333);
    expect(evaluateAmount('0.1+0.2')).toBe(30);
    expect(evaluateAmount('50−80')).toBe(-3000);
    expect(evaluateAmount('1.005×1')).toBe(101);
  });
  it('rejects incomplete or invalid input', () => {
    expect(evaluateAmount('')).toBeNull();
    expect(evaluateAmount('12+')).toBeNull();
    expect(evaluateAmount('×12')).toBeNull();
    expect(evaluateAmount('5÷0')).toBeNull();
    expect(evaluateAmount('abc')).toBeNull();
  });
  it('builds expressions sensibly', () => {
    expect(type(['1', '2', '+', '×', '3'])).toBe('12×3'); // op replaces op
    expect(type(['+', '5'])).toBe('5'); // no leading op
    expect(type(['.', '5'])).toBe('0.5');
    expect(type(['1', '.', '.', '2', '5', '9'])).toBe('1.25'); // one dot, 2 decimals
    expect(type(['0', '0', '7'])).toBe('7'); // no leading zeros
    expect(type(['9', '+', '1', '='])).toBe('10');
    expect(type(['5', '−', '9', '='])).toBe('5−9'); // negative result kept as is
    expect(type(['4', '2', 'back'])).toBe('4');
    expect(hasOperator('12+3')).toBe(true);
    expect(hasOperator('12.5')).toBe(false);
  });
});
