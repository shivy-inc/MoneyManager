export interface UpiPayee {
  pa: string; // payee UPI ID
  pn: string | null; // payee name
  am: number | null; // amount in paise
  tn: string | null; // note
}

const UPI_ID = /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/;
export const isUpiId = (s: string): boolean => UPI_ID.test(s.trim());

/** Parse a `upi://pay?...` QR/link. Returns null for anything else or a missing/invalid payee. */
export function parseUpi(text: string): UpiPayee | null {
  const m = /^upi:\/\/pay\?(.*)$/i.exec(text.trim());
  if (!m) {
    return null;
  }
  const q: Record<string, string> = {};
  for (const part of m[1].split('&')) {
    const i = part.indexOf('=');
    if (i > 0) {
      try {
        q[part.slice(0, i).toLowerCase()] = decodeURIComponent(
          part.slice(i + 1).replace(/\+/g, ' '),
        );
      } catch {
        return null;
      }
    }
  }
  if (!q.pa || !isUpiId(q.pa)) {
    return null;
  }
  const amt =
    q.am && /^\d+(\.\d{1,2})?$/.test(q.am)
      ? Math.round(Number(q.am) * 100)
      : null;
  return {
    pa: q.pa.trim(),
    pn: q.pn?.trim() || null,
    am: amt && amt > 0 ? amt : null,
    tn: q.tn?.trim() || null,
  };
}

export type UpiApp = 'phonepe' | 'paytm';
export const UPI_SCHEMES: Record<UpiApp, string> = {
  phonepe: 'phonepe',
  paytm: 'paytmmp',
};

/** Build the payment deep link for an app. */
export function buildUpiLink(
  app: UpiApp,
  p: {
    pa: string;
    pn?: string | null;
    amountMinor: number;
    note?: string | null;
  },
): string {
  const e = encodeURIComponent;
  const parts = [`pa=${e(p.pa.trim())}`];
  if (p.pn) {
    parts.push(`pn=${e(p.pn)}`);
  }
  parts.push(`am=${(p.amountMinor / 100).toFixed(2)}`, 'cu=INR');
  if (p.note) {
    parts.push(`tn=${e(p.note.slice(0, 80))}`);
  }
  return `${UPI_SCHEMES[app]}://pay?${parts.join('&')}`;
}
