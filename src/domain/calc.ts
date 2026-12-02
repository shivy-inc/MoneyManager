import {minorToInput} from './money';

/** Keys on the amount keypad. */
export type PadKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '.'
  | '+'
  | '−'
  | '×'
  | '÷'
  | '='
  | 'back';

const OPS = ['+', '−', '×', '÷'];
const isOp = (c: string) => OPS.includes(c);

/** The number currently being typed (after the last operator). */
const lastNumber = (expr: string) => expr.split(/[+−×÷]/).pop() ?? '';

/** True when the text has an operator in it (so "=" / OK would compute it). */
export const hasOperator = (expr: string): boolean =>
  /[+−×÷]/.test(expr.replace(/^−/, ''));

/**
 * Evaluates a keypad expression ("120+35.5×2") with normal precedence and
 * returns paise rounded to the nearest paisa, or null when incomplete/invalid.
 */
export function evaluateAmount(expr: string): number | null {
  const tokens = expr.replace(/[₹,\s]/g, '').match(/\d*\.?\d+|\d+\.|[+−×÷]/g);
  if (!tokens || tokens.join('') !== expr.replace(/[₹,\s]/g, '')) {
    return null;
  }
  // number (op number)*
  const nums: number[] = [];
  const ops: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (i % 2 === 0) {
      if (isOp(tok)) {
        return null;
      }
      nums.push(Number(tok));
    } else {
      if (!isOp(tok)) {
        return null;
      }
      ops.push(tok);
    }
  }
  if (nums.length !== ops.length + 1) {
    return null;
  }
  // × and ÷ first
  const n2: number[] = [nums[0]];
  const o2: string[] = [];
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const v = nums[i + 1];
    if (op === '×' || op === '÷') {
      if (op === '÷' && v === 0) {
        return null;
      }
      const prev = n2.pop() as number;
      n2.push(op === '×' ? prev * v : prev / v);
    } else {
      o2.push(op);
      n2.push(v);
    }
  }
  let total = n2[0];
  for (let i = 0; i < o2.length; i++) {
    total = o2[i] === '+' ? total + n2[i + 1] : total - n2[i + 1];
  }
  if (!Number.isFinite(total)) {
    return null;
  }
  // toFixed trims float noise (1.005×100 = 100.4999…) before rounding to paise.
  const paise = Number((total * 100).toFixed(6));
  return Math.sign(paise) * Math.round(Math.abs(paise));
}

const MAX_LEN = 40;

/** Applies one keypad press to the expression text. */
export function pressKey(expr: string, key: PadKey): string {
  if (key === 'back') {
    return expr.slice(0, -1);
  }
  if (key === '=') {
    const v = evaluateAmount(expr);
    return v === null || v < 0 ? expr : minorToInput(v);
  }
  if (expr.length >= MAX_LEN) {
    return expr;
  }
  const last = expr.slice(-1);
  if (isOp(key)) {
    if (expr === '' || last === '.') {
      return expr;
    }
    return isOp(last) ? expr.slice(0, -1) + key : expr + key;
  }
  const num = lastNumber(expr);
  if (key === '.') {
    if (num.includes('.')) {
      return expr;
    }
    return expr + (num === '' ? '0.' : '.');
  }
  // digit
  if (num.includes('.') && num.split('.')[1].length >= 2) {
    return expr; // paise only
  }
  if (num === '0') {
    return expr.slice(0, -1) + key; // no leading zeros
  }
  if (!num.includes('.') && num.length >= 9) {
    return expr; // up to ₹99,99,99,999 per number
  }
  return expr + key;
}

/** Positive paise from keypad text (a plain number or an expression), else null. */
export function positiveAmount(text: string): number | null {
  const v = evaluateAmount(text);
  return v !== null && v > 0 ? v : null;
}
