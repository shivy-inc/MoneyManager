import React from 'react';
import * as S from '~/screens';
import {render, resetScreens} from '~/test-utils/screens';

jest.mock(
  '@react-navigation/native',
  () => require('~/test-utils/navMock').navMock,
);

describe('accounts screens', () => {
  beforeEach(resetScreens);

  it('Accounts: balances include transfers and opening balance', async () => {
    const {text} = await render(<S.AccountsScreen />);
    expect(text).toContain('Balance');
    expect(text).not.toContain('Net worth');
    expect(text).toContain('Bank');
    expect(text).toContain('Cash');
    expect(text).toContain('₹50.00'); // cash received the transfer
  });
});
