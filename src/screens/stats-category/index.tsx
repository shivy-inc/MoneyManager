import React, {useEffect, useMemo} from 'react';
import {ScrollView, View} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {BudgetBar} from '~/components/BudgetBar';
import {Card} from '~/components/Card';
import {PercentRow} from '~/components/PercentRow';
import {Text} from '~/components/Text';
import {TrendPanel} from '~/components/TrendPanel';
import {rankColor} from '~/constants/rankColors';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  CatLite,
  TrendMode,
  capStatus,
  categoryRollup,
  formatMoney,
  inRange,
  rangeLabel,
  topLevelId,
} from '~/domain';
import {useData} from '~/stores/data';
import {useUi} from '~/stores/ui';
import {useTrend} from './useTrend';

/** Stats 2: one main category — trend graph plus its subcategories for the selected period. */
export function StatsCategoryScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const params = useRoute().params as {
    categoryId: number;
    month?: string;
    mode?: TrendMode;
    day?: string;
  };
  const globalMonth = useUi(s => s.month);
  const {transactions, categories} = useData();
  const cats = categories as CatLite[];
  const cat = cats.find(c => c.id === params.categoryId);
  const income = cat?.type === 'income';
  const color = cat?.color ?? t.colors.teal;

  const trend = useTrend(
    params.categoryId,
    false,
    params.day ?? `${params.month ?? globalMonth}-01`,
    params.mode ?? 'month',
  );
  const range = trend.selected.range;

  const periodTx = useMemo(() => {
    const byId = new Map(cats.map(c => [c.id, c]));
    return transactions.filter(
      x =>
        x.type !== 'transfer' &&
        inRange(x.day, range) &&
        topLevelId(byId, x.categoryId) === params.categoryId,
    );
  }, [transactions, cats, range, params.categoryId]);
  const row = useMemo(
    () => categoryRollup(periodTx, cats, cat?.type ?? 'expense')[0],
    [periodTx, cats, cat],
  );

  useEffect(() => {
    nav.setOptions({title: cat?.name ?? 'Category'});
  }, [nav, cat?.name]);

  const total = row?.totalMinor ?? 0;
  const cap = cat?.monthlyCapMinor ?? null;
  const showCap = trend.mode === 'month' && cap;
  const status = capStatus(total, showCap ? cap : null);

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
          capMinor={cap}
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
        {showCap && cap ? (
          <>
            <BudgetBar ratio={total / cap} status={status} />
            <Text
              variant="footnote"
              color={status === 'over' ? 'redText' : 'ink2'}>
              {total <= cap
                ? `${formatMoney(cap - total, {
                    trimZeros: true,
                  })} left of ${formatMoney(cap, {trimZeros: true})} cap`
                : `Over cap by ${formatMoney(total - cap, {trimZeros: true})}`}
            </Text>
          </>
        ) : null}
      </Card>
      <View
        style={{
          marginTop: 16,
          backgroundColor: t.colors.surface,
          borderTopWidth: 1,
          borderTopColor: t.colors.line,
        }}>
        {!row || row.children.length === 0 ? (
          <Text variant="callout" color="ink2" style={{padding: 16}}>
            No transactions in this period.
          </Text>
        ) : (
          row.children.map((c, i) => (
            <PercentRow
              key={c.categoryId}
              percent={total ? (c.totalMinor / total) * 100 : 0}
              color={rankColor(i, !!income)}
              name={c.categoryId === params.categoryId ? 'Other' : c.name}
              amount={formatMoney(c.totalMinor)}
              amountColor={income ? 'blue' : 'ink'}
              last={i === row.children.length - 1}
              onPress={() =>
                nav.navigate('StatsSub', {
                  categoryId: c.categoryId,
                  mode: trend.mode,
                  day: range.start,
                })
              }
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}
