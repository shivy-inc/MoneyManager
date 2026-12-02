import React from 'react';
import {AccountSheet, CategorySheet, DateSheet} from '~/components/Pickers';
import type {TxType} from '~/domain';
import type {Account, Category} from '~/db/schema';
import type {Sheet} from './logic';

/** The category / account / to-account / date pickers of the transaction form. */
export function FormSheets({
  sheet,
  onClose,
  kind,
  categories,
  accounts,
  categoryId,
  accountId,
  toAccountId,
  day,
  weekStartDay,
  onCategory,
  onAccount,
  onToAccount,
  onDay,
}: {
  sheet: Sheet | null;
  onClose: () => void;
  kind: TxType;
  categories: Category[];
  accounts: Account[];
  categoryId: number | null;
  accountId: number | null;
  toAccountId: number | null;
  day: string;
  weekStartDay: number;
  onCategory: (id: number | null) => void;
  onAccount: (id: number) => void;
  onToAccount: (id: number) => void;
  onDay: (day: string) => void;
}): React.JSX.Element {
  return (
    <>
      <CategorySheet
        visible={sheet === 'cat'}
        type={kind === 'income' ? 'income' : 'expense'}
        categories={categories}
        selectedId={categoryId}
        onClose={onClose}
        onSelect={onCategory}
      />
      <AccountSheet
        visible={sheet === 'acc'}
        title={kind === 'transfer' ? 'From account' : 'Account'}
        accounts={accounts.filter(a => !a.archived)}
        selectedId={accountId}
        onClose={onClose}
        onSelect={onAccount}
      />
      <AccountSheet
        visible={sheet === 'to'}
        title="To account"
        accounts={accounts.filter(a => !a.archived && a.id !== accountId)}
        selectedId={toAccountId}
        onClose={onClose}
        onSelect={onToAccount}
      />
      <DateSheet
        visible={sheet === 'date'}
        day={day}
        weekStartDay={weekStartDay}
        onClose={onClose}
        onSelect={onDay}
      />
    </>
  );
}
