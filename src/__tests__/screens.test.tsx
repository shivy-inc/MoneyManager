import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {ToastProvider} from '~/components/Toast';
import {ThemeProvider} from '~/layout/ThemeProvider';
import * as S from '~/screens';
import {parseSettings} from '~/stores/settings';
import {useData} from '~/stores/data';
import {useUi} from '~/stores/ui';

let mockParams: Record<string, unknown> = {};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    setOptions: jest.fn(),
  }),
  useRoute: () => ({params: mockParams}),
}));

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
const fixture = () => ({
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

async function render(el: React.ReactElement) {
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

describe('screens render with data', () => {
  beforeEach(() => {
    mockParams = {};
    txId = 0;
    useData.setState(fixture());
    useUi.setState({
      month: '2026-08',
      view: 'list',
      search: '',
      searchOpen: false,
      summaryOpen: false,
    });
  });

  it('Daily list: totals match the design fixture, budget bar text, day groups', async () => {
    const collapsed = await render(<S.DailyScreen />);
    expect(collapsed.text).toContain('Balance · ₹738.44'); // collapsed by default
    expect(collapsed.text).not.toContain('₹3,150.00');
    useUi.setState({summaryOpen: true});
    const {text} = await render(<S.DailyScreen />);
    expect(text).toContain('August 2026');
    expect(text).toContain('₹738.44'); // net
    expect(text).toContain('₹3,150.00'); // income
    expect(text).toContain('₹2,411.56'); // expense
    expect(text).toContain('₹388.44 left of ₹2,800 budget');
    expect(text).toContain("Trader Joe's");
    expect(text).toContain('Bank → Cash'); // transfer row
  });

  it('Daily calendar view', async () => {
    useUi.setState({view: 'calendar'});
    const {text} = await render(<S.DailyScreen />);
    expect(text).toContain('Sun');
    expect(text).toContain('3k');
  });

  it('Stats expense: caps over / near / under', async () => {
    const {text} = await render(<S.StatsScreen />);
    expect(text).toContain('Housing takes 64% of spending.');
    expect(text).toContain('Over cap by ₹96.20');
    expect(text).toContain('Near cap · ₹51.70 left');
    expect(text).toContain('left of ₹288 cap');
  });

  it('Stats category: 12-month trend and subcategory split', async () => {
    mockParams = {categoryId: 1, month: '2026-08'};
    const {text} = await render(<S.StatsCategoryScreen />);
    expect(text).toContain('₹1,536.20');
    expect(text).toContain('Rent');
    expect(text).toContain('Over cap by ₹96.20');
  });

  it('Stats sub: trend, by-day and by-description views', async () => {
    mockParams = {categoryId: 2, mode: 'month', day: '2026-08-01'};
    const r = await render(<S.StatsSubScreen />);
    expect(r.text).toContain('Week');
    expect(r.text).toContain('Year');
    expect(r.text).toContain('By description');
    expect(r.text).toContain('Rent — August');
  });

  it('Categories grid and subcategory list', async () => {
    const grid = (await render(<S.CategoriesScreen />)).text;
    expect(grid).toContain('Housing');
    expect(grid).toContain('1 sub');
    expect(grid).not.toContain('Rent');
    mockParams = {categoryId: 1};
    const subs = (await render(<S.CategorySubsScreen />)).text;
    expect(subs).toContain('Housing');
    expect(subs).not.toContain('Edit Housing');
    expect(subs).toContain('Rent');
  });

  it('Accounts: balances include transfers and opening balance', async () => {
    const {text} = await render(<S.AccountsScreen />);
    expect(text).toContain('Balance');
    expect(text).not.toContain('Net worth');
    expect(text).toContain('Bank');
    expect(text).toContain('Cash');
    expect(text).toContain('₹50.00'); // cash received the transfer
  });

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

  it('TxEdit: new (3 segments incl. Transfer) and edit with delete', async () => {
    mockParams = {day: '2026-08-20'};
    const created = await render(<S.TxEditScreen />);
    expect(created.text).toContain('New transaction');
    // No default account: the form guides you to pick one.
    expect(created.text).toContain('Select account');
    for (const seg of ['Expense', 'Income', 'Transfer']) {
      expect(created.text).toContain(seg);
    }
    mockParams = {transactionId: 2};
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
    mockParams = {
      upi: {pa: 'Shop@OKHDFC', pn: 'Sharma Store', am: 12050, tn: null},
    };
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

    mockParams = {upi: {pa: 'new@ybl', pn: null, am: null, tn: null}};
    const fresh = await render(<S.TxEditScreen />);
    expect(fresh.text).toContain('Select category');
  });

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
    mockParams = {transactionId: useData.getState().transactions[0].id};
    const {text} = await render(<S.TxEditScreen />);
    // Keeps its own rate (83.5), not today's 90.
    expect(text).toContain('≈ ₹835.00 · 1 USD = ₹83.5');
    expect(text).toContain('$');
  });

  it('CategoryEdit: new and existing', async () => {
    expect((await render(<S.CategoryEditScreen />)).text).toContain(
      'Parent category',
    );
    mockParams = {categoryId: 3};
    const t = (await render(<S.CategoryEditScreen />)).text;
    expect(t).toContain('Monthly cap');
  });
});
