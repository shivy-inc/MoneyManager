import {UPI_APPS, UpiApp, isUpiApp} from '~/utils/upi';
import {SubCurrency, parseSubCurrencies} from '~/domain/currency';

export interface AppSettings {
  currency: string;
  monthStartDay: number;
  weekStartDay: number; // 0 = Sunday … 6 = Saturday
  autocomplete: boolean;
  theme: 'system' | 'light' | 'dark';
  monthlyBudgetMinor: number | null;
  reminderTime: string | null; // HH:mm
  passcodeEnabled: boolean;
  /** UPI apps shown when paying, in display order. */
  paymentApps: UpiApp[];
  defaultPaymentApp: UpiApp;
  /** Extra currencies for entering amounts, with manual rates to the main currency. */
  subCurrencies: SubCurrency[];
}

export function parseSettings(raw: Record<string, string>): AppSettings {
  const num = (k: string, d: number) => {
    const n = Number(raw[k]);
    return raw[k] !== undefined && Number.isFinite(n) ? n : d;
  };
  const theme =
    raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : 'system';
  const budget = raw.monthlyBudgetMinor ? Number(raw.monthlyBudgetMinor) : 0;
  return {
    currency: raw.currency || 'INR',
    subCurrencies: parseSubCurrencies(raw.subCurrencies, raw.currency || 'INR'),
    monthStartDay: Math.min(28, Math.max(1, num('monthStartDay', 1))),
    weekStartDay: ((num('weekStartDay', 0) % 7) + 7) % 7,
    autocomplete: num('autocomplete', 1) !== 0,
    theme,
    monthlyBudgetMinor: budget > 0 ? budget : null,
    reminderTime: raw.reminderTime || null,
    passcodeEnabled: raw.passcodeEnabled === '1',
    ...parsePaymentApps(raw),
  };
}

export const DEFAULT_PAYMENT_APP: UpiApp = 'phonepe';

/** All apps on by default; the default app is always one of the enabled ones. */
function parsePaymentApps(raw: Record<string, string>): {
  paymentApps: UpiApp[];
  defaultPaymentApp: UpiApp;
} {
  const picked =
    raw.paymentApps === undefined
      ? UPI_APPS
      : UPI_APPS.filter(a => raw.paymentApps.split(',').includes(a));
  const apps = picked.length ? picked : [DEFAULT_PAYMENT_APP];
  const d = raw.defaultPaymentApp ?? '';
  return {
    paymentApps: apps,
    defaultPaymentApp: isUpiApp(d) && apps.includes(d) ? d : apps[0],
  };
}
