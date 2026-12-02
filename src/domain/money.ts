import {currencyInfo} from './currency';

const MINUS = '−';

let mainCurrency = 'INR';
/** Sets the app's main currency (used when formatMoney gets no `currency`). */
export function setMainCurrency(code: string): void {
  mainCurrency = code || 'INR';
}
export const getMainCurrency = (): string => mainCurrency;

/** 1234567 → 1,234,567 */
export function groupWestern(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Indian digit grouping: 1234567 → 12,34,567 */
export function groupIndian(intPart: string): string {
  if (intPart.length <= 3) {
    return intPart;
  }
  const last3 = intPart.slice(-3);
  const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

export interface FormatOptions {
  /** Prefix + / − (use for signed list amounts). */
  signed?: boolean;
  /** Include the ₹ symbol (default true). */
  symbol?: boolean;
  /** Drop ".00" for whole amounts. */
  trimZeros?: boolean;
  /** Currency code; defaults to the main currency. */
  currency?: string;
}

/**
 * Money from integer hundredths (paise, cents…): 12980000 → ₹1,29,800.00.
 * INR uses Indian grouping; other currencies group in thousands. Zero-decimal
 * currencies (JPY…) round to whole units.
 */
export function formatMoney(minor: number, opts: FormatOptions = {}): string {
  const {signed = false, symbol = true, trimZeros = false} = opts;
  const info = currencyInfo(opts.currency ?? mainCurrency);
  const whole = info.decimals === 0;
  const abs = Math.abs(Math.round(whole ? minor / 100 : minor));
  const units = whole ? abs : Math.floor(abs / 100);
  const paise = whole ? 0 : abs % 100;
  let body = (info.code === 'INR' ? groupIndian : groupWestern)(String(units));
  if (!whole && !(trimZeros && paise === 0)) {
    body += `.${String(paise).padStart(2, '0')}`;
  }
  const sym = symbol ? info.symbol : '';
  if (minor < 0) {
    return `${MINUS}${sym}${body}`;
  }
  return `${signed && minor > 0 ? '+' : ''}${sym}${body}`;
}

/** Parse user input ("1,299.5", "₹250") into paise; null when invalid. */
export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[₹,\s]/g, '');
  if (!/^\d*\.?\d{0,2}$/.test(cleaned) || cleaned === '' || cleaned === '.') {
    return null;
  }
  const [r, p = ''] = cleaned.split('.');
  return Number(r || '0') * 100 + Number(p.padEnd(2, '0'));
}

/** Minor units → plain editable string ("1299.50", "250"). */
export function minorToInput(minor: number): string {
  const abs = Math.abs(minor);
  const r = Math.floor(abs / 100);
  const p = abs % 100;
  return p === 0 ? String(r) : `${r}.${String(p).padStart(2, '0')}`;
}

/** Compact amount for tight cells: 1250 → 1.3k, 1,20,000 → 1.2L, 2.5 crore → 2.5Cr (rupees, no symbol). */
export function formatCompact(minor: number): string {
  const r = Math.abs(minor) / 100;
  const trim = (n: number) =>
    String(Math.round(n * 10) / 10).replace(/\.0$/, '');
  if (r >= 1e7) {
    return `${trim(r / 1e7)}Cr`;
  }
  if (r >= 1e5) {
    return `${trim(r / 1e5)}L`;
  }
  if (r >= 1e3) {
    return `${trim(r / 1e3)}k`;
  }
  return String(Math.round(r));
}
