import React, {useMemo, useState} from 'react';
import {FlatList, View} from 'react-native';
import {Chip} from '~/components/Chip';
import {DayHeader} from '~/components/DayHeader';
import {EmptyState} from '~/components/EmptyState';
import {TxRow} from '~/components/TxRow';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  CatLite,
  DayGroup,
  TxLite,
  filterTransactions,
  groupByDay,
} from '~/domain';
import {useDataPick} from '~/stores/data';

type Item = {kind: 'head'; group: DayGroup} | {kind: 'tx'; tx: TxLite};

/** Stable keys (no index), so inserting a row doesn't remount the rows below. */
const keyOf = (it: Item) =>
  it.kind === 'head' ? `h${it.group.day}` : `t${it.tx.id}`;

export function AllTransactionsScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const openTx = React.useCallback(
    (tx: TxLite) => nav.navigate('TxEdit', {transactionId: tx.id}),
    [nav],
  );
  const {transactions, categories, accounts} = useDataPick(
    'transactions',
    'categories',
    'accounts',
  );
  const [ids, setIds] = useState<number[]>([]);
  const tops = useMemo(() => categories.filter(c => !c.parentId), [categories]);
  const items = useMemo<Item[]>(() => {
    const list = filterTransactions(
      transactions,
      categories as CatLite[],
      accounts,
      {categoryIds: ids},
    );
    const out: Item[] = [];
    for (const g of groupByDay(list)) {
      out.push({kind: 'head', group: g});
      g.items.forEach(tx => out.push({kind: 'tx', tx}));
    }
    return out;
  }, [transactions, categories, accounts, ids]);
  return (
    <View style={{flex: 1, backgroundColor: t.colors.bg}}>
      <View style={{height: 52, justifyContent: 'center'}}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={tops}
          keyExtractor={c => String(c.id)}
          contentContainerStyle={{
            gap: 8,
            paddingHorizontal: 16,
            alignItems: 'center',
          }}
          renderItem={({item}) => (
            <Chip
              label={item.name}
              color={item.color ?? t.colors.teal}
              on={ids.length === 0 || ids.includes(item.id)}
              onPress={() =>
                setIds(p =>
                  p.includes(item.id)
                    ? p.filter(x => x !== item.id)
                    : [...p, item.id],
                )
              }
            />
          )}
        />
      </View>
      <FlatList
        alwaysBounceVertical={false}
        data={items}
        keyExtractor={keyOf}
        initialNumToRender={30}
        windowSize={9}
        ListEmptyComponent={
          <EmptyState
            title="No transactions"
            body="Nothing matches this filter."
          />
        }
        renderItem={({item}) =>
          item.kind === 'head' ? (
            <DayHeader
              day={item.group.day}
              income={item.group.income}
              expense={item.group.expense}
            />
          ) : (
            <View style={{backgroundColor: t.colors.surface}}>
              <TxRow tx={item.tx} onPress={openTx} />
            </View>
          )
        }
      />
    </View>
  );
}
