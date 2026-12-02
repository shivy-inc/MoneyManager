import React, {useMemo, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {BudgetBar} from '~/components/BudgetBar';
import {Card} from '~/components/Card';
import {SectionHeader} from '~/components/SectionHeader';
import {Text} from '~/components/Text';
import {TrendLine} from '~/components/TrendLine';
import {TxRow} from '~/components/TxRow';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  CatLite,
  capStatus,
  categoryRollup,
  formatMoney,
  inMonth,
  monthLabel,
  monthlyTrend,
  monthlyTrendExact,
  topLevelId,
} from '~/domain';
import {useData} from '~/stores/data';
import {useUi} from '~/stores/ui';

export function StatsCategoryScreen(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const params = useRoute().params as {categoryId: number; month?: string};
  const globalMonth = useUi(s => s.month);
  const [month, setMonth] = useState(params.month ?? globalMonth);
  const {transactions, categories, appSettings} = useData();
  const msd = appSettings.monthStartDay;
  const cats = categories as CatLite[];
  const cat = cats.find(c => c.id === params.categoryId);
  const color = cat?.color ?? t.colors.teal;

  const trend = useMemo(
    () =>
      monthlyTrend(
        transactions,
        cats,
        params.categoryId,
        maxMonth(month, globalMonth),
        12,
        msd,
      ),
    [transactions, cats, params.categoryId, globalMonth, month, msd],
  );
  const monthTx = useMemo(() => {
    const byId = new Map(cats.map(c => [c.id, c]));
    return inMonth(transactions, month, msd).filter(
      x =>
        x.type !== 'transfer' &&
        topLevelId(byId, x.categoryId) === params.categoryId,
    );
  }, [transactions, cats, month, msd, params.categoryId]);
  const row = useMemo(
    () => categoryRollup(monthTx, cats, cat?.type ?? 'expense')[0],
    [monthTx, cats, cat],
  );
  React.useEffect(() => {
    nav.setOptions({title: cat?.name ?? 'Category'});
  }, [nav, cat?.name]);

  const total = row?.totalMinor ?? 0;
  const cap = cat?.monthlyCapMinor ?? null;
  const status = capStatus(total, cap);
  const avg = Math.round(
    trend.reduce((s, p) => s + p.totalMinor, 0) / trend.length,
  );

  return (
    <ScrollView
      style={{backgroundColor: t.colors.bg}}
      contentContainerStyle={{padding: 16, gap: 12, paddingBottom: 32}}>
      <Card style={{padding: 16, gap: 10}}>
        <Text
          variant="micro"
          color="ink2"
          style={{textTransform: 'uppercase', letterSpacing: 0.6}}>
          {monthLabel(month)}
        </Text>
        <Text variant="display" color={cat?.type === 'income' ? 'blue' : 'ink'}>
          {formatMoney(total)}
        </Text>
        {cap ? (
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
        ) : (
          <Text variant="footnote" color="ink2">
            No monthly cap · 12-month average {formatMoney(avg)}
          </Text>
        )}
      </Card>
      <Card style={{padding: 16, gap: 8}}>
        <Text variant="bodyStrong">Last 12 months</Text>
        <TrendLine
          data={trend}
          selected={month}
          onSelect={setMonth}
          color={color}
          capMinor={cap}
        />
      </Card>
      {row && row.children.length > 0 ? (
        <>
          <SectionHeader title="Subcategories" />
          <Card style={{overflow: 'hidden'}}>
            {row.children.map((c, i) => (
              <View
                key={c.categoryId}
                style={{
                  padding: 14,
                  gap: 8,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: t.colors.line2,
                }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}>
                  <Text variant="body">{c.name}</Text>
                  <Text variant="amount">{formatMoney(c.totalMinor)}</Text>
                </View>
                <TrendLine
                  data={monthlyTrendExact(
                    transactions,
                    c.categoryId,
                    maxMonth(month, globalMonth),
                    12,
                    msd,
                  )}
                  selected={month}
                  onSelect={setMonth}
                  color={color}
                  height={80}
                />
              </View>
            ))}
          </Card>
        </>
      ) : null}
      <SectionHeader title="Transactions" />
      <Card style={{overflow: 'hidden'}}>
        {monthTx.length === 0 ? (
          <Text variant="callout" color="ink2" style={{padding: 16}}>
            No transactions this month.
          </Text>
        ) : (
          monthTx.map(x => (
            <TxRow
              key={x.id}
              tx={x}
              showDay
              onPress={() => nav.navigate('TxEdit', {transactionId: x.id})}
            />
          ))
        )}
      </Card>
    </ScrollView>
  );
}

const maxMonth = (a: string, b: string) => (a > b ? a : b);
