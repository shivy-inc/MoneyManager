import React from 'react';
import {Segmented} from './Segmented';
import type {TxType} from '~/domain';

/** Income / Expense / Transfer tabs used by the transaction and repeat forms. */
export function TxTypeTabs({
  value,
  onChange,
}: {
  value: TxType;
  onChange: (k: TxType) => void;
}): React.JSX.Element {
  return (
    <Segmented
      value={value}
      onChange={onChange}
      options={[
        {value: 'income', label: 'Income'},
        {value: 'expense', label: 'Expense'},
        {value: 'transfer', label: 'Transfer'},
      ]}
    />
  );
}
