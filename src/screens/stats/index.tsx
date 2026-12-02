import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, View} from 'react-native';
import {Card} from '~/components/Card';
import {Donut} from '~/components/Donut';
import {BudgetBar} from '~/components/BudgetBar';
import {EmptyState} from '~/components/EmptyState';
import {IconTile} from '~/components/IconTile';
import {MonthSwitcher} from '~/components/MonthSwitcher';
import {Screen} from '~/components/Screen';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  CatLite,
  RollupRow,
  categoryRollup,
  formatMoney,
  inMonth,
  shiftMonth,
  totals,
} from '~/domain';
import {useData} from '~/stores/data';
import {useUi} from '~/stores/ui';

export function capLine(r: RollupRow): {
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

type Tab = 'expense' | 'income';

function StatsPage({
  month,
  tab,
  setTab,
}: {
  month: string;
  tab: Tab;
  setTab: (t: Tab) => void;
}): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  const {transactions, categories, appSettings} = useData();
  const msd = appSettings.monthStartDay;

  const monthTx = useMemo(
    () => inMonth(transactions, month, msd),
    [transactions, month, msd],
  );
  const prevTx = useMemo(
    () => inMonth(transactions, shiftMonth(month, -1), msd),
    [transactions, month, msd],
  );
  const tot = useMemo(() => totals(monthTx), [monthTx]);
  const prevTot = useMemo(() => totals(prevTx), [prevTx]);
  const rows = useMemo(
    () => categoryRollup(monthTx, categories as CatLite[], tab),
    [monthTx, categories, tab],
  );
  const total = tab === 'expense' ? tot.expense : tot.income;
  const prevTotal = tab === 'expense' ? prevTot.expense : prevTot.income;
  const palette = [
    t.colors.teal,
    t.colors.blue,
    t.colors.violet,
    t.colors.amber,
    t.colors.slate,
  ];
  const colorOf = (r: RollupRow, i: number) =>
    tab === 'income' ? t.colors.blue : r.color ?? palette[i % palette.length];

  const top = rows[0];
  const delta = total - prevTotal;
  const insight = top
    ? tab === 'expense'
      ? `${top.name} takes ${Math.round(top.share * 100)}% of spending.`
      : `${top.name} is ${Math.round(top.share * 100)}% of income this month.`
    : 'Nothing recorded this month.';
  const vs = prevTotal
    ? `${delta >= 0 ? '+' : '−'}${formatMoney(Math.abs(delta))} vs last month`
    : 'No data last month';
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
          paddingVertical: 8,
          alignItems: 'center',
          borderRadius: t.radii.sm,
          backgroundColor: on ? t.colors.surface : 'transparent',
        }}>
        <Text variant="micro" color="ink2">
          {label}
        </Text>
        <Text
          variant="bodyStrong"
          color={on ? (key === 'income' ? 'blue' : 'ink') : 'ink2'}>
          {formatMoney(amount)}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      contentContainerStyle={{padding: 16, gap: 12, paddingBottom: 32}}>
      <View
        style={{
          flexDirection: 'row',
          padding: 3,
          gap: 3,
          backgroundColor: t.colors.line2,
          borderRadius: t.radii.md,
        }}>
        {tabBtn('income', 'Income', tot.income)}
        {tabBtn('expense', 'Expense', tot.expense)}
      </View>
      {rows.length === 0 ? (
        <EmptyState
          icon="pie"
          title="No data"
          body="Add transactions to see where your money goes."
        />
      ) : (
        <>
          <Card style={{padding: 16, alignItems: 'center', gap: 12}}>
            <Donut
              label={tab === 'expense' ? 'Spent' : 'Earned'}
              total={formatMoney(total)}
              segments={rows.map((r, i) => ({
                value: r.totalMinor,
                color: colorOf(r, i),
              }))}
            />
            <View style={{alignSelf: 'stretch', gap: 2}}>
              <Text
                variant="micro"
                color="ink2"
                style={{textTransform: 'uppercase', letterSpacing: 0.6}}>
                {tab === 'expense' ? 'Biggest share' : 'Main source'}
              </Text>
              <Text variant="bodyStrong">{insight}</Text>
              <Text variant="footnote" color="ink2">
                {vs}
                {tab === 'expense' && budget
                  ? ` · ${Math.round(
                      (tot.expense / budget) * 100,
                    )}% of ${formatMoney(budget, {trimZeros: true})} budget`
                  : ''}
              </Text>
            </View>
          </Card>
          <Card style={{overflow: 'hidden'}}>
            {rows.map((r, i) => {
              const line = capLine(r);
              const color = colorOf(r, i);
              return (
                <Pressable
                  key={r.categoryId}
                  accessibilityRole="button"
                  onPress={() =>
                    nav.navigate('StatsCategory', {
                      categoryId: r.categoryId,
                      month,
                    })
                  }
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    padding: 12,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: t.colors.line2,
                  }}>
                  <IconTile icon={r.icon ?? 'spark'} color={color} />
                  <View style={{flex: 1, gap: 4}}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                      }}>
                      <Text
                        variant="bodyStrong"
                        numberOfLines={1}
                        style={{flex: 1}}>
                        {r.name}
                      </Text>
                      <Text
                        variant="amount"
                        color={tab === 'income' ? 'blue' : 'ink'}>
                        {formatMoney(r.totalMinor)}
                      </Text>
                    </View>
                    {tab === 'expense' && r.capMinor ? (
                      <BudgetBar
                        ratio={r.totalMinor / r.capMinor}
                        status={r.status}
                        height={5}
                      />
                    ) : null}
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                      }}>
                      <Text
                        variant="footnote"
                        color={tab === 'expense' ? line.color : 'ink2'}
                        style={{
                          fontWeight:
                            line.bold && tab === 'expense'
                              ? t.fonts.semibold
                              : t.fonts.regular,
                        }}>
                        {tab === 'expense'
                          ? line.text
                          : `${r.count} transaction${r.count === 1 ? '' : 's'}`}
                      </Text>
                      <Text variant="footnote" color="ink2">
                        {Math.round(r.share * 100) || '<1'}%
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

/** Gallery-style pager over previous / current / next month; header stays fixed. */
export function StatsScreen(): React.JSX.Element {
  const month = useUi(s => s.month);
  const setMonth = useUi(s => s.setMonth);
  const [tab, setTab] = useState<Tab>('expense');
  const [w, setW] = useState(0);
  const ref = React.useRef<React.ComponentRef<typeof ScrollView>>(null);

  React.useEffect(() => {
    if (w > 0) {
      ref.current?.scrollTo({x: w, animated: false});
    }
  }, [month, w]);

  return (
    <Screen>
      <View
        style={{height: 48, alignItems: 'center', justifyContent: 'center'}}>
        <MonthSwitcher month={month} onChange={setMonth} hideArrows />
      </View>
      <View style={{flex: 1}} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {w > 0 ? (
          <ScrollView
            ref={ref}
            horizontal
            pagingEnabled
            directionalLockEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{x: w, y: 0}}
            onMomentumScrollEnd={e => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / w);
              if (idx !== 1) {
                setMonth(shiftMonth(month, idx - 1));
              }
            }}>
            {[-1, 0, 1].map(d => (
              <View key={d} style={{width: w}}>
                <StatsPage
                  month={shiftMonth(month, d)}
                  tab={tab}
                  setTab={setTab}
                />
              </View>
            ))}
          </ScrollView>
        ) : (
          <StatsPage month={month} tab={tab} setTab={setTab} />
        )}
      </View>
    </Screen>
  );
}
