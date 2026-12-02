import React, {useEffect, useMemo, useState} from 'react';
import type {TxLite} from '~/domain';
import {ScrollView, View} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {Card} from '~/components/Card';
import {DayHeader} from '~/components/DayHeader';
import {PercentRow, RowGroup} from '~/components/PercentRow';
import {Segmented} from '~/components/Segmented';
import {Text} from '~/components/Text';
import {TrendPanel} from '~/components/TrendPanel';
import {TxRow} from '~/components/TxRow';
import {rankColor} from '~/constants/rankColors';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  TrendMode,
  formatMoney,
  groupByDay,
  inRange,
  rangeLabel,
} from '~/domain';
import {useDataPick} from '~/stores/data';
import {useTrend} from '~/stores/hooks';

/** Stats 3: one subcategory — trend graph, then its transactions by day or grouped by description. */
export function StatsSubScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const openTx = React.useCallback(
    (tx: TxLite) => nav.navigate('TxEdit', {transactionId: tx.id}),
    [nav],
  );
  const params = useRoute().params as {
    categoryId: number;
    mode?: TrendMode;
    day?: string;
  };
  const {transactions, categories} = useDataPick('transactions', 'categories');
  const cat = categories.find(c => c.id === params.categoryId);
  const income = cat?.type === 'income';
  const color = cat?.color ?? t.colors.teal;
  const [group, setGroup] = useState<'day' | 'description'>('day');

  const trend = useTrend(
    params.categoryId,
    true,
    params.day ?? new Date().toISOString().slice(0, 10),
    params.mode ?? 'month',
  );
  const range = trend.selected.range;

  const periodTx = useMemo(
    () =>
      transactions.filter(
        x =>
          x.type !== 'transfer' &&
          x.categoryId === params.categoryId &&
          inRange(x.day, range),
      ),
    [transactions, params.categoryId, range],
  );
  const total = periodTx.reduce((s, x) => s + x.amountMinor, 0);

  const byDescription = useMemo(() => {
    const m = new Map<string, {name: string; total: number; count: number}>();
    for (const x of periodTx) {
      const name = x.description?.trim() || '(no description)';
      const key = name.toLowerCase();
      const e = m.get(key) ?? {name, total: 0, count: 0};
      e.total += x.amountMinor;
      e.count++;
      m.set(key, e);
    }
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [periodTx]);

  useEffect(() => {
    nav.setOptions({title: cat?.name ?? 'Subcategory'});
  }, [nav, cat?.name]);

  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{paddingBottom: 32}}>
      <View style={{padding: 16}}>
        <TrendPanel
          mode={trend.mode}
          onMode={trend.setMode}
          buckets={trend.buckets}
          selectedKey={trend.selected.month}
          onSelect={trend.select}
          color={color}
        />
      </View>
      <Card style={{marginHorizontal: 16, padding: 14, gap: 6}}>
        <Text
          variant="micro"
          color="ink2"
          style={{textTransform: 'uppercase', letterSpacing: 0.6}}>
          {rangeLabel(range, trend.mode === 'year' ? 'year' : 'week')}
        </Text>
        <Text variant="display" color={income ? 'blue' : 'ink'}>
          {formatMoney(total)}
        </Text>
        <Text variant="footnote" color="ink2">
          {periodTx.length} transaction{periodTx.length === 1 ? '' : 's'}
        </Text>
      </Card>
      <View style={{padding: 16}}>
        <Segmented
          value={group}
          onChange={setGroup}
          options={[
            {value: 'day', label: 'By day'},
            {value: 'description', label: 'By description'},
          ]}
        />
      </View>
      {periodTx.length === 0 ? (
        <RowGroup>
          <Text variant="callout" color="ink2" style={{padding: 16}}>
            No transactions in this period.
          </Text>
        </RowGroup>
      ) : group === 'description' ? (
        <RowGroup>
          {byDescription.map((d, i) => (
            <PercentRow
              key={d.name}
              percent={total ? (d.total / total) * 100 : 0}
              color={rankColor(i, !!income)}
              icon={cat?.icon ?? 'spark'}
              name={d.name}
              sub={`${d.count} transaction${d.count === 1 ? '' : 's'}`}
              amount={formatMoney(d.total)}
              amountColor={income ? 'blue' : 'ink'}
              last={i === byDescription.length - 1}
            />
          ))}
        </RowGroup>
      ) : (
        groupByDay(periodTx).map(g => (
          <View key={g.day}>
            <DayHeader day={g.day} income={g.income} expense={g.expense} />
            <RowGroup>
              {g.items.map((x, i) => (
                <View key={x.id}>
                  <TxRow tx={x} onPress={openTx} />
                  {i < g.items.length - 1 ? (
                    <View
                      style={{
                        height: 1,
                        backgroundColor: t.colors.line2,
                        marginLeft: 66,
                      }}
                    />
                  ) : null}
                </View>
              ))}
            </RowGroup>
          </View>
        ))
      )}
    </ScrollView>
  );
}
