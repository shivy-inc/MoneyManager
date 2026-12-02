import React from 'react';
import * as S from '~/screens';
import {useData} from '~/stores/data';
import {setParams} from '~/test-utils/navMock';
import {render, resetScreens} from '~/test-utils/screens';

jest.mock(
  '@react-navigation/native',
  () => require('~/test-utils/navMock').navMock,
);

describe('tx-edit screens', () => {
  beforeEach(resetScreens);

  it('TxEdit: new (3 segments incl. Transfer) and edit with delete', async () => {
    setParams({day: '2026-08-20'});
    const created = await render(<S.TxEditScreen />);
    expect(created.text).toContain('New transaction');
    // No default account: the form guides you to pick one.
    expect(created.text).toContain('Select account');
    for (const seg of ['Expense', 'Income', 'Transfer']) {
      expect(created.text).toContain(seg);
    }
    setParams({transactionId: 2});
    const edited = await render(<S.TxEditScreen />);
    expect(edited.text).toContain('Edit transaction');
    expect(edited.text).toContain('Food & Drink');
    expect(JSON.stringify(edited.tree.toJSON())).toContain(
      'Delete transaction',
    );
  });
  it('TxEdit: scanned UPI code opens Pay with the remembered category', async () => {
    useData.setState({
      upiPayees: [
        {
          upiId: 'shop@okhdfc',
          name: 'Sharma Store',
          categoryId: 3,
          description: 'Weekly groceries',
          note: 'Remembered note',
          updatedAt: '',
        },
      ],
    });
    setParams({
      upi: {pa: 'Shop@OKHDFC', pn: 'Sharma Store', am: 12050, tn: null},
    });
    const pay = await render(<S.TxEditScreen />);
    expect(pay.text).toContain('Pay');
    expect(pay.text).toContain('Shop@OKHDFC');
    expect(pay.text).toContain('Food & Drink');
    expect(pay.text).toContain('Pay with PhonePe');
    expect(pay.text).not.toContain('Transfer');
    const json = JSON.stringify(pay.tree.toJSON());
    expect(pay.text).toContain('120.50');
    // Remembered description/note are copied in.
    expect(json).toContain('"value":"Weekly groceries"');
    expect(json).toContain('"value":"Remembered note"');

    setParams({upi: {pa: 'new@ybl', pn: null, am: null, tn: null}});
    const fresh = await render(<S.TxEditScreen />);
    expect(fresh.text).toContain('Select category');
  });
  it('TxEdit: entry typed in a sub currency edits in that currency', async () => {
    useData.setState({
      appSettings: {
        ...useData.getState().appSettings,
        subCurrencies: [{code: 'USD', rate: 90}],
      },
      transactions: [
        {
          ...useData.getState().transactions[1],
          amountMinor: 83500,
          currency: 'USD',
          foreignAmountMinor: 1000,
        },
      ],
    });
    setParams({transactionId: useData.getState().transactions[0].id});
    const {text} = await render(<S.TxEditScreen />);
    // Keeps its own rate (83.5), not today's 90.
    expect(text).toContain('≈ ₹835.00 · 1 USD = ₹83.5');
    expect(text).toContain('$');
  });
});
