import React, {useMemo} from 'react';
import {Pressable, ScrollView, View} from 'react-native';
import {PercentRow, RowGroup} from '~/components/PercentRow';
import {Donut} from '~/components/Donut';
import {rankColor} from '~/constants/rankColors';
import {EmptyState} from '~/components/EmptyState';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  CatLite,
  RollupRow,
  categoryRollup,
  formatMoney,
  DayRange,
  inRange,
  totals,
} from '~/domain';
import {useDataPick} from '~/stores/data';
function capLine(r: RollupRow): {
  text: string;
  color: string;
  bold: boolean;
} {
  const f = (n: number) => formatMoney(n, {trimZeros: true});
  if (r.capMinor === null || r.leftMinor === null) {
    return {text: 'No monthly cap', color: 'ink2', bold: false};
  }
  if (r.status === 'over') {
    return {
      text: `Over cap by ${f(-r.leftMinor)}`,
      color: 'redText',
      bold: true,
    };
  }
  if (r.status === 'near') {
    return {
      text: `Near cap · ${f(r.leftMinor)} left`,
      color: 'amberText',
      bold: true,
    };
  }
  return {
    text: `${f(r.leftMinor)} left of ${f(r.capMinor)} cap`,
    color: 'ink2',
    bold: false,
  };
}

export type Tab = 'expense' | 'income';

export function StatsPage({
  range,
  prev,
  month,
  tab,
  setTab,
}: {
  range: DayRange;
  prev: DayRange;
  /** Set only in month mode: enables drill-down and the budget %. */
  month: string | null;
  tab: Tab;
  setTab: (t: Tab) => void;
}): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const {transactions, categories, appSettings} = useDataPick(
    'transactions',
    'categories',
    'appSettings',
  );

  const monthTx = useMemo(
    () => transactions.filter(x => inRange(x.day, range)),
    [transactions, range],
  );
  const prevTx = useMemo(
    () => transactions.filter(x => inRange(x.day, prev)),
    [transactions, prev],
  );
  const tot = useMemo(() => totals(monthTx), [monthTx]);
  const prevTot = useMemo(() => totals(prevTx), [prevTx]);
  const rows = useMemo(
    () => categoryRollup(monthTx, categories as CatLite[], tab),
    [monthTx, categories, tab],
  );
  const total = tab === 'expense' ? tot.expense : tot.income;
  const prevTotal = tab === 'expense' ? prevTot.expense : prevTot.income;
  const colorOf = (_r: RollupRow, i: number) => rankColor(i, tab === 'income');

  // Slices under 5% are merged into a single "Other" segment in the chart (the list keeps them all).
  const donutSegments = useMemo(() => {
    const big = rows.map((r, i) => ({r, i})).filter(({r}) => r.share >= 0.05);
    const small = rows.filter(r => r.share < 0.05);
    const segs = big.map(({r, i}) => ({
      value: r.totalMinor,
      color: colorOf(r, i),
      name: r.name,
      amount: formatMoney(r.totalMinor),
    }));
    if (small.length > 1) {
      const sum = small.reduce((a, r) => a + r.totalMinor, 0);
      segs.push({
        value: sum,
        color: t.colors.slate,
        name: `Other (${small.length})`,
        amount: formatMoney(sum),
      });
    } else if (small.length === 1) {
      const i = rows.indexOf(small[0]);
      segs.push({
        value: small[0].totalMinor,
        color: colorOf(small[0], i),
        name: small[0].name,
        amount: formatMoney(small[0].totalMinor),
      });
    }
    return segs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, tab, t.colors.slate]);

  const top = rows[0];
  const delta = total - prevTotal;
  const insight = top
    ? tab === 'expense'
      ? `${top.name} takes ${Math.round(top.share * 100)}% of spending.`
      : `${top.name} is ${Math.round(
          top.share * 100,
        )}% of income in this period.`
    : 'Nothing recorded in this period.';
  const vs = prevTotal
    ? `${delta >= 0 ? '+' : '−'}${formatMoney(
        Math.abs(delta),
      )} vs previous period`
    : 'No data in the previous period';
  const budget = appSettings.monthlyBudgetMinor;

  const tabBtn = (key: 'expense' | 'income', label: string, amount: number) => {
    const on = tab === key;
    return (
      <Pressable
        key={key}
        accessibilityRole="tab"
        accessibilityState={{selected: on}}
        onPress={() => setTab(key)}
        style={{
          flex: 1,
          minHeight: 48,
          alignItems: 'center',
          justifyContent: 'center',
          borderBottomWidth: 3,
          borderBottomColor: on ? t.colors.teal : t.colors.line,
        }}>
        <Text
          variant="bodyStrong"
          color={on ? (key === 'income' ? 'blue' : 'ink') : 'ink2'}>
          {label} {formatMoney(amount)}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={{paddingBottom: 32}}>
      <View style={{flexDirection: 'row'}}>
        {tabBtn('income', 'Income', tot.income)}
        {tabBtn('expense', 'Exp.', tot.expense)}
      </View>
      {rows.length === 0 ? (
        <EmptyState
          icon="pie"
          title="No data"
          body="Add transactions to see where your money goes."
        />
      ) : (
        <>
          <View style={{alignItems: 'center', paddingVertical: 4}}>
            <Donut
              label={tab === 'expense' ? 'Spent' : 'Earned'}
              total={formatMoney(total)}
              segments={donutSegments}
            />
          </View>
          <Text
            variant="footnote"
            color="ink2"
            style={{paddingHorizontal: 16, paddingBottom: 8}}>
            {insight} {vs}
            {tab === 'expense' && budget && month !== null
              ? ` · ${Math.round(
                  (tot.expense / budget) * 100,
                )}% of ${formatMoney(budget, {trimZeros: true})} budget`
              : ''}
          </Text>
          <RowGroup>
            {rows.map((r, i) => (
              <PercentRow
                key={r.categoryId}
                percent={r.share * 100}
                color={colorOf(r, i)}
                icon={r.icon ?? 'spark'}
                name={r.name}
                amount={formatMoney(r.totalMinor)}
                amountColor={tab === 'income' ? 'blue' : 'ink'}
                sub={
                  month !== null && tab === 'expense' && r.capMinor
                    ? capLine(r).text
                    : undefined
                }
                subColor={capLine(r).color}
                last={i === rows.length - 1}
                onPress={
                  month === null
                    ? undefined
                    : () =>
                        nav.navigate('StatsCategory', {
                          categoryId: r.categoryId,
                          month,
                        })
                }
              />
            ))}
          </RowGroup>
        </>
      )}
    </ScrollView>
  );
}
