import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {ToastProvider} from '~/components/Toast';
import {ThemeProvider} from '~/layout/ThemeProvider';
import {parseSettings} from '~/stores/settings';
import {useData} from '~/stores/data';
import {useUi} from '~/stores/ui';
import {setParams} from './navMock';

/**
 * Screen-test helpers. In a test file:
 *   jest.mock('@react-navigation/native', () => require('~/test-utils/navMock').navMock);
 *   beforeEach(resetScreens);
 */
const acc = (
  id: number,
  name: string,
  kind: 'cash' | 'bank' | 'card',
  openingMinor = 0,
) => ({
  id,
  name,
  kind,
  openingMinor,
  color: '#3A72D4',
  sort: id,
  archived: false,
  sourceUid: null,
});
const cat = (
  id: number,
  name: string,
  type: 'expense' | 'income',
  parentId: number | null,
  cap: number | null,
  icon = 'spark',
) => ({
  id,
  name,
  type,
  parentId,
  icon,
  color: type === 'income' ? '#3A72D4' : '#EE6352',
  monthlyCapMinor: cap,
  sort: id,
  sourceUid: null,
});
let txId = 0;
const tx = (
  type: 'expense' | 'income' | 'transfer',
  amountMinor: number,
  categoryId: number | null,
  day: string,
  description: string,
  accountId = 1,
  toAccountId: number | null = null,
) => ({
  id: ++txId,
  type,
  amountMinor,
  description,
  note: null,
  categoryId,
  accountId,
  toAccountId,
  occurredAt: `${day}T12:00:00+05:30`,
  day,
  recurrenceId: null,
  sourceUid: null,
  currency: null,
  foreignAmountMinor: null,
  createdAt: '',
  updatedAt: '',
});

// Design sample (Stats.dc.html), August 2026: expense 2,411.56 / income 3,150.00
export const fixture = () => ({
  ready: true,
  accounts: [
    acc(1, 'Bank', 'bank', 100000),
    acc(2, 'Cash', 'cash'),
    acc(3, 'Card', 'card'),
  ],
  categories: [
    cat(1, 'Housing', 'expense', null, 144000, 'home'),
    cat(2, 'Rent', 'expense', 1, null, 'home'),
    cat(3, 'Food & Drink', 'expense', null, 60000, 'food'),
    cat(4, 'Transport', 'expense', null, 28800, 'bus'),
    cat(5, 'Salary', 'income', null, null, 'brief'),
    cat(6, 'Shopping', 'expense', null, 24000, 'bag'),
    cat(7, 'Health', 'expense', null, null, 'heart'),
    cat(8, 'Freelance', 'income', null, null, 'spark'),
  ],
  transactions: [
    tx('expense', 153620, 2, '2026-08-01', 'Rent — August'),
    tx('expense', 54830, 3, '2026-08-12', "Trader Joe's"),
    tx('expense', 21240, 4, '2026-08-14', 'Metro card'),
    tx('income', 303000, 5, '2026-08-01', 'Salary — August'),
    tx('expense', 9646, 6, '2026-08-10', 'Uniqlo'),
    tx('expense', 1820, 7, '2026-08-10', 'Pharmacy'),
    tx('income', 12000, 8, '2026-08-12', 'Freelance invoice #24'),
    tx('transfer', 5000, null, '2026-08-05', '', 1, 2),
  ],
  recurrences: [],
  settings: {currency: 'INR'},
  appSettings: {...parseSettings({}), monthlyBudgetMinor: 280000},
});

export async function render(el: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <ToastProvider>{el}</ToastProvider>
      </ThemeProvider>,
    );
  });
  const text = tree.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''))
    .join(' | ');
  return {tree, text};
}

/** Load the August 2026 design fixture into the stores and clear route params. */
export function resetScreens(): void {
  setParams({});
  txId = 0;
  const data = fixture();
  useData.setState({
    ...data,
    categoryById: new Map(data.categories.map(c => [c.id, c])),
    accountById: new Map(data.accounts.map(a => [a.id, a])),
  });
  useUi.setState({
    month: '2026-08',
    view: 'list',
    search: '',
    searchOpen: false,
    summaryOpen: false,
  });
}
