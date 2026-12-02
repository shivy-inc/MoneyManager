import {parseSettings} from '../settings';

describe('payment app settings', () => {
  it('defaults to all apps with PhonePe as default', () => {
    const s = parseSettings({});
    expect(s.paymentApps).toEqual(['phonepe', 'gpay', 'paytm', 'cred', 'bhim']);
    expect(s.defaultPaymentApp).toBe('phonepe');
  });
  it('keeps the chosen apps and default', () => {
    const s = parseSettings({
      paymentApps: 'cred,gpay',
      defaultPaymentApp: 'cred',
    });
    expect(s.paymentApps).toEqual(['gpay', 'cred']);
    expect(s.defaultPaymentApp).toBe('cred');
  });
  it('falls back when the default is not enabled or the list is empty', () => {
    expect(
      parseSettings({paymentApps: 'paytm,bhim', defaultPaymentApp: 'phonepe'})
        .defaultPaymentApp,
    ).toBe('paytm');
    const empty = parseSettings({paymentApps: ''});
    expect(empty.paymentApps).toEqual(['phonepe']);
    expect(empty.defaultPaymentApp).toBe('phonepe');
  });
});
