import React, {useMemo} from 'react';
import {FlatList, ScrollView, View} from 'react-native';
import {DayHeader} from '~/components/DayHeader';
import {EmptyState} from '~/components/EmptyState';
import {TxRow} from '~/components/TxRow';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {DayGroup, TxLite, groupByDay, shiftMonth} from '~/domain';
import {useData} from '~/stores/data';
import {useFilteredMonth, useMonthTransactions} from '~/stores/hooks';
import {useUi} from '~/stores/ui';

type Item =
  | {kind: 'head'; group: DayGroup}
  | {kind: 'tx'; tx: TxLite; first: boolean; last: boolean};

/** Stable keys (no index), so inserting a row doesn't remount the rows below. */
const keyOf = (it: Item) =>
  it.kind === 'head' ? `h${it.group.day}` : `t${it.tx.id}`;

/** One month's transactions, grouped by day. */
function MonthList({month}: {month: string}): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const openTx = React.useCallback(
    (tx: TxLite) => nav.navigate('TxEdit', {transactionId: tx.id}),
    [nav],
  );
  const accountCount = useData(s => s.accounts.length);
  const seedDefaults = useData(s => s.seedDefaults);
  const monthTx = useMonthTransactions(month);
  const filtered = useFilteredMonth(month);

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    for (const g of groupByDay(filtered)) {
      out.push({kind: 'head', group: g});
      g.items.forEach((tx, i) =>
        out.push({
          kind: 'tx',
          tx,
          first: i === 0,
          last: i === g.items.length - 1,
        }),
      );
    }
    return out;
  }, [filtered]);

  return (
    <FlatList
      alwaysBounceVertical={false}
      data={items}
      keyExtractor={keyOf}
      contentContainerStyle={{paddingHorizontal: 16, paddingBottom: 96}}
      ListEmptyComponent={
        accountCount === 0 ? (
          <EmptyState
            icon="wallet"
            title="Set up your money"
            body="Start with a cash account and common categories, or import your data from More › Import & export."
            action="Use defaults"
            onAction={seedDefaults}
          />
        ) : (
          <EmptyState
            title={monthTx.length === 0 ? 'Nothing here yet' : 'No matches'}
            body={
              monthTx.length === 0
                ? 'No transactions this month. Tap + to add one.'
                : 'Try a different search.'
            }
          />
        )
      }
      renderItem={({item}) =>
        item.kind === 'head' ? (
          <DayHeader
            day={item.group.day}
            income={item.group.income}
            expense={item.group.expense}
          />
        ) : (
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderTopLeftRadius: item.first ? t.radii.card : 0,
              borderTopRightRadius: item.first ? t.radii.card : 0,
              borderBottomLeftRadius: item.last ? t.radii.card : 0,
              borderBottomRightRadius: item.last ? t.radii.card : 0,
              overflow: 'hidden',
            }}>
            <TxRow tx={item.tx} onPress={openTx} />
            {!item.last ? (
              <View
                style={{
                  height: 1,
                  backgroundColor: t.colors.line2,
                  marginLeft: 66,
                }}
              />
            ) : null}
          </View>
        )
      }
    />
  );
}

/**
 * Gallery-style pager: previous / current / next month side by side. Dragging slides to the
 * neighbour; on settle the month is committed and the pager silently re-centres.
 */
export function DailyList(): React.JSX.Element {
  const month = useUi(s => s.month);
  const setMonth = useUi(s => s.setMonth);
  const [size, setSize] = React.useState({w: 0, h: 0});
  const ref = React.useRef<React.ComponentRef<typeof ScrollView>>(null);

  React.useEffect(() => {
    if (size.w > 0) {
      ref.current?.scrollTo({x: size.w, animated: false});
    }
  }, [month, size.w]);

  const onEnd = (x: number) => {
    const idx = Math.round(x / size.w);
    if (idx !== 1) {
      setMonth(shiftMonth(month, idx - 1));
    }
  };

  return (
    <View
      style={{flex: 1}}
      onLayout={e =>
        setSize({
          w: e.nativeEvent.layout.width,
          h: e.nativeEvent.layout.height,
        })
      }>
      {size.w > 0 ? (
        <ScrollView
          ref={ref}
          horizontal
          pagingEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{x: size.w, y: 0}}
          onMomentumScrollEnd={e => onEnd(e.nativeEvent.contentOffset.x)}>
          {[-1, 0, 1].map(d => (
            <View key={d} style={{width: size.w, height: size.h}}>
              <MonthList month={shiftMonth(month, d)} />
            </View>
          ))}
        </ScrollView>
      ) : (
        <MonthList month={month} />
      )}
    </View>
  );
}
