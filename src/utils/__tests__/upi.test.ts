import {buildUpiLink, isUpiId, parseUpi} from '../upi';

describe('upi', () => {
  it('parses a shop QR', () => {
    expect(
      parseUpi('upi://pay?pa=shop@okhdfc&pn=Sharma%20Store&cu=INR'),
    ).toEqual({
      pa: 'shop@okhdfc',
      pn: 'Sharma Store',
      am: null,
      tn: null,
    });
  });
  it('reads amount and note in paise', () => {
    const p = parseUpi('upi://pay?pa=a.b@ybl&am=120.50&tn=Lunch+bill');
    expect(p).toMatchObject({am: 12050, tn: 'Lunch bill'});
  });
  it('rejects non-UPI, missing or bad payee', () => {
    expect(parseUpi('https://example.com')).toBeNull();
    expect(parseUpi('upi://pay?pn=NoId')).toBeNull();
    expect(parseUpi('upi://pay?pa=notanid')).toBeNull();
  });
  it('passes merchant params (mc, tr, sign) through untouched', () => {
    const p = parseUpi(
      'upi://pay?pa=shop@okhdfc&pn=Shop&mc=5411&tr=ABC123&sign=a+b/c==&cu=INR',
    );
    expect(p?.extra).toEqual(['mc=5411', 'tr=ABC123', 'sign=a+b/c==']);
    expect(
      buildUpiLink('phonepe', {
        pa: 'shop@okhdfc',
        amountMinor: 100,
        extra: p?.extra,
      }),
    ).toBe(
      'phonepe://pay?pa=shop%40okhdfc&am=1.00&cu=INR&mc=5411&tr=ABC123&sign=a+b/c==',
    );
  });
  it('validates ids', () => {
    expect(isUpiId('9876543210@paytm')).toBe(true);
    expect(isUpiId('nope')).toBe(false);
  });
  it('builds app links with encoded fields', () => {
    expect(
      buildUpiLink('phonepe', {
        pa: 'shop@okhdfc',
        pn: 'Sharma Store',
        amountMinor: 12050,
        note: 'Tea & snacks',
      }),
    ).toBe(
      'phonepe://pay?pa=shop%40okhdfc&pn=Sharma%20Store&am=120.50&cu=INR&tn=Tea%20%26%20snacks',
    );
    expect(buildUpiLink('paytm', {pa: 'a@ybl', amountMinor: 100})).toBe(
      'paytmmp://pay?pa=a%40ybl&am=1.00&cu=INR',
    );
    expect(buildUpiLink('gpay', {pa: 'a@ybl', amountMinor: 100})).toBe(
      'gpay://upi/pay?pa=a%40ybl&am=1.00&cu=INR',
    );
    expect(buildUpiLink('cred', {pa: 'a@ybl', amountMinor: 100})).toMatch(
      /^credpay:\/\/upi\/pay\?/,
    );
    expect(buildUpiLink('bhim', {pa: 'a@ybl', amountMinor: 100})).toMatch(
      /^bhim:\/\/pay\?/,
    );
  });
});
