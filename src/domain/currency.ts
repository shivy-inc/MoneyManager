export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  /** Digits after the decimal point when displayed (amounts are always stored in hundredths). */
  decimals: number;
}

/** Currencies offered in the pickers. INR first; the rest alphabetical by name. */
export const CURRENCIES: CurrencyInfo[] = [
  {code: 'INR', name: 'Indian rupee', symbol: '₹', decimals: 2},
  {code: 'AED', name: 'UAE dirham', symbol: 'AED ', decimals: 2},
  {code: 'AUD', name: 'Australian dollar', symbol: 'A$', decimals: 2},
  {code: 'BDT', name: 'Bangladeshi taka', symbol: '৳', decimals: 2},
  {code: 'GBP', name: 'British pound', symbol: '£', decimals: 2},
  {code: 'CAD', name: 'Canadian dollar', symbol: 'C$', decimals: 2},
  {code: 'CNY', name: 'Chinese yuan', symbol: 'CN¥', decimals: 2},
  {code: 'EUR', name: 'Euro', symbol: '€', decimals: 2},
  {code: 'HKD', name: 'Hong Kong dollar', symbol: 'HK$', decimals: 2},
  {code: 'IDR', name: 'Indonesian rupiah', symbol: 'Rp', decimals: 0},
  {code: 'JPY', name: 'Japanese yen', symbol: 'JP¥', decimals: 0},
  {code: 'KRW', name: 'South Korean won', symbol: '₩', decimals: 0},
  {code: 'LKR', name: 'Sri Lankan rupee', symbol: 'Rs ', decimals: 2},
  {code: 'MYR', name: 'Malaysian ringgit', symbol: 'RM', decimals: 2},
  {code: 'MVR', name: 'Maldivian rufiyaa', symbol: 'Rf ', decimals: 2},
  {code: 'NPR', name: 'Nepalese rupee', symbol: 'रू', decimals: 2},
  {code: 'NZD', name: 'New Zealand dollar', symbol: 'NZ$', decimals: 2},
  {code: 'PHP', name: 'Philippine peso', symbol: '₱', decimals: 2},
  {code: 'QAR', name: 'Qatari riyal', symbol: 'QR ', decimals: 2},
  {code: 'SAR', name: 'Saudi riyal', symbol: 'SR ', decimals: 2},
  {code: 'SGD', name: 'Singapore dollar', symbol: 'S$', decimals: 2},
  {code: 'CHF', name: 'Swiss franc', symbol: 'CHF ', decimals: 2},
  {code: 'THB', name: 'Thai baht', symbol: '฿', decimals: 2},
  {code: 'USD', name: 'US dollar', symbol: '$', decimals: 2},
  {code: 'VND', name: 'Vietnamese dong', symbol: '₫', decimals: 0},
];

const BY_CODE = new Map(CURRENCIES.map(c => [c.code, c]));

/** Known currency, or a plain fallback using the code as its symbol. */
export function currencyInfo(code: string): CurrencyInfo {
  return (
    BY_CODE.get(code) ?? {code, name: code, symbol: `${code} `, decimals: 2}
  );
}

/** A sub currency and its rate: 1 unit of `code` = `rate` units of the main currency. */
export interface SubCurrency {
  code: string;
  rate: number;
}

/** Reads the `subCurrencies` setting (JSON); drops bad entries and the main currency. */
export function parseSubCurrencies(
  raw: string | undefined,
  main: string,
): SubCurrency[] {
  if (!raw) {
    return [];
  }
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) {
      return [];
    }
    const seen = new Set<string>([main]);
    const out: SubCurrency[] = [];
    for (const x of list) {
      const code = typeof x?.code === 'string' ? x.code.toUpperCase() : '';
      const rate = Number(x?.rate);
      if (/^[A-Z]{3}$/.test(code) && rate > 0 && !seen.has(code)) {
        seen.add(code);
        out.push({code, rate});
      }
    }
    return out;
  } catch {
    return [];
  }
}

/** Foreign hundredths → main-currency hundredths at `rate`, to the nearest hundredth. */
export function toMain(foreignMinor: number, rate: number): number {
  return Math.round(Number((foreignMinor * rate).toFixed(6)));
}

/** Rate text ("83.25", "0.5695") → number, or null when not a positive number. */
export function parseRate(text: string): number | null {
  const t = text.replace(/[,\s]/g, '');
  if (!/^\d*\.?\d{0,6}$/.test(t) || t === '' || t === '.') {
    return null;
  }
  const n = Number(t);
  return n > 0 ? n : null;
}

/** Rate for display, without trailing zeros: 83.5, 0.5695. */
export const formatRate = (rate: number): string =>
  String(Number(rate.toFixed(6)));

/**
 * Rate to the main currency for an entry typed in `currency`: the entry's own
 * saved rate when it was already in that currency, else today's sub rate.
 */
export function entryRate(
  currency: string,
  main: string,
  subs: SubCurrency[],
  existing?: {
    currency?: string | null;
    amountMinor: number;
    foreignAmountMinor?: number | null;
  },
): number | null {
  if (currency === main) {
    return 1;
  }
  if (
    existing?.currency === currency &&
    existing.foreignAmountMinor &&
    existing.foreignAmountMinor > 0
  ) {
    return existing.amountMinor / existing.foreignAmountMinor;
  }
  return subs.find(s => s.code === currency)?.rate ?? null;
}

/** Keypad currency chips: main, then subs, plus `current` if it was since removed. */
export function padCurrencyList(
  main: string,
  subs: SubCurrency[],
  current: string,
): string[] {
  const list = [main, ...subs.map(s => s.code)];
  return list.includes(current) ? list : [...list, current];
}
