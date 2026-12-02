export interface AppSettings {
  currency: string;
  monthStartDay: number;
  weekStartDay: number; // 0 = Sunday … 6 = Saturday
  autocomplete: boolean;
  theme: 'system' | 'light' | 'dark';
  monthlyBudgetMinor: number | null;
  reminderTime: string | null; // HH:mm
  passcodeEnabled: boolean;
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
    monthStartDay: Math.min(28, Math.max(1, num('monthStartDay', 1))),
    weekStartDay: ((num('weekStartDay', 0) % 7) + 7) % 7,
    autocomplete: num('autocomplete', 1) !== 0,
    theme,
    monthlyBudgetMinor: budget > 0 ? budget : null,
    reminderTime: raw.reminderTime || null,
    passcodeEnabled: raw.passcodeEnabled === '1',
  };
}
