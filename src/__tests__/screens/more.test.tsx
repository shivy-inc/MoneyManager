import React from 'react';
import * as S from '~/screens';
import {render, resetScreens} from '~/test-utils/screens';

jest.mock(
  '@react-navigation/native',
  () => require('~/test-utils/navMock').navMock,
);

describe('more screens', () => {
  beforeEach(resetScreens);

  it('All transactions, Categories, Repeats, More, settings, Backup, Import/export', async () => {
    expect((await render(<S.AllTransactionsScreen />)).text).toContain(
      'Trader Joe',
    );
    expect((await render(<S.CategoriesScreen />)).text).toContain(
      'Food & Drink',
    );
    expect((await render(<S.RepeatsScreen />)).text).toContain('No repeats');
    const more = (await render(<S.MoreScreen />)).text;
    for (const row of [
      'Categories',
      'Import & export',
      'Transaction settings',
      'Passcode',
      'Backup & restore',
      'Payment apps',
    ]) {
      expect(more).toContain(row);
    }
    expect((await render(<S.TransactionSettingsScreen />)).text).toContain(
      'Month starts on day',
    );
    const pay = (await render(<S.PaymentAppsScreen />)).text;
    for (const app of ['PhonePe', 'Google Pay', 'Paytm', 'CRED', 'BHIM']) {
      expect(pay).toContain(app);
    }
    const bk = (await render(<S.BackupScreen />)).text;
    expect(bk).toContain('Back up now');
    expect(bk).toContain('Email a backup');
    expect(bk).toContain('On this device');
    const ie = (await render(<S.ImportExportScreen />)).text;
    expect(ie).toContain('Reset all data');
    expect(ie).toContain('JSON backup');
    expect(ie).toContain('Choose a file');
  });
});
