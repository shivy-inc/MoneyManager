import React from 'react';
import * as S from '~/screens';
import {useData} from '~/stores/data';
import {render, resetScreens} from '~/test-utils/screens';

jest.mock(
  '@react-navigation/native',
  () => require('~/test-utils/navMock').navMock,
);

describe('currencies screens', () => {
  beforeEach(resetScreens);

  it('Currencies: main and sub currencies with rates', async () => {
    const empty = (await render(<S.CurrenciesScreen />)).text;
    expect(empty).toContain('Indian rupee');
    expect(empty).toContain('No sub currencies');
    useData.setState({
      appSettings: {
        ...useData.getState().appSettings,
        subCurrencies: [
          {code: 'USD', rate: 83.5},
          {code: 'JPY', rate: 0.5695},
        ],
      },
    });
    const list = (await render(<S.CurrenciesScreen />)).text;
    expect(list).toContain('US dollar');
    expect(list).toContain('1 USD = ₹83.5');
    expect(list).toContain('1 JPY = ₹0.5695');
  });
});
