import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, View} from 'react-native';
import {Card} from '~/components/Card';
import {Donut} from '~/components/Donut';
import {BudgetBar} from '~/components/BudgetBar';
import {EmptyState} from '~/components/EmptyState';
import {Icon} from '~/components/Icon';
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
  DayRange,
  StatsMode,
  addDays,
  addMonths,
  inRange,
  monthLabel,
  monthPeriod,
  previousRange,
  rangeLabel,
  shiftMonth,
  todayLocal,
  weekRange,
  yearRange,
  totals,
} from '~/domain';
import {BottomSheet} from '~/components/BottomSheet';
import {DateSheet} from '~/screens/tx-edit/pickers';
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
  const {transactions, categories, appSettings} = useData();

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
                {tab === 'expense' && budget && month !== null
                  ? ` · ${Math.round(
                      (tot.expense / budget) * 100,
                    )}% of ${formatMoney(budget, {trimZeros: true})} budget`
                  : ''}
              </Text>
            </View>
          </Card>
          <Card style={{overflow: 'hidden'}}>
            {rows.map((r, i) => {
              const showCap = month !== null && tab === 'expense';
              const line = showCap
                ? capLine(r)
                : {
                    text: `${r.count} transaction${r.count === 1 ? '' : 's'}`,
                    color: 'ink2',
                    bold: false,
                  };
              const color = colorOf(r, i);
              return (
                <Pressable
                  key={r.categoryId}
                  accessibilityRole="button"
                  disabled={month === null}
                  onPress={() =>
                    month !== null &&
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
                    {showCap && r.capMinor ? (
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
                        color={line.color}
                        style={{
                          fontWeight: line.bold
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

const MODES: {value: StatsMode; label: string}[] = [
  {value: 'week', label: 'Weekly'},
  {value: 'month', label: 'Monthly'},
  {value: 'year', label: 'Annually'},
  {value: 'custom', label: 'Custom'},
];

/** Gallery-style pager over previous / current / next period; header stays fixed. */
export function StatsScreen(): React.JSX.Element {
  const t = useTheme();
  const month = useUi(s => s.month);
  const setMonth = useUi(s => s.setMonth);
  const {monthStartDay, weekStartDay} = useData(s => s.appSettings);
  const [tab, setTab] = useState<Tab>('expense');
  const [mode, setMode] = useState<StatsMode>('month');
  const [anchor, setAnchor] = useState(todayLocal());
  const [custom, setCustom] = useState<DayRange>(() =>
    monthPeriod(month, monthStartDay),
  );
  const [menu, setMenu] = useState(false);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);
  const [w, setW] = useState(0);
  const ref = React.useRef<React.ComponentRef<typeof ScrollView>>(null);

  const rangeAt = (off: number): DayRange => {
    switch (mode) {
      case 'week':
        return weekRange(anchor, weekStartDay, off);
      case 'year':
        return yearRange(anchor, off);
      case 'custom':
        return custom;
      default:
        return monthPeriod(shiftMonth(month, off), monthStartDay);
    }
  };
  const prevAt = (off: number): DayRange =>
    mode === 'custom' ? previousRange(custom) : rangeAt(off - 1);
  const label =
    mode === 'month' ? monthLabel(month) : rangeLabel(rangeAt(0), mode);
  const paged = mode !== 'custom';
  const step = (delta: number) => {
    if (mode === 'month') {
      setMonth(shiftMonth(month, delta));
    } else if (mode === 'week') {
      setAnchor(addDays(anchor, 7 * delta));
    } else if (mode === 'year') {
      setAnchor(addMonths(anchor, 12 * delta));
    }
  };

  React.useEffect(() => {
    if (w > 0) {
      ref.current?.scrollTo({x: w, animated: false});
    }
  }, [month, anchor, mode, w]);

  const page = (off: number) => (
    <StatsPage
      range={rangeAt(off)}
      prev={prevAt(off)}
      month={mode === 'month' ? shiftMonth(month, off) : null}
      tab={tab}
      setTab={setTab}
    />
  );

  return (
    <Screen>
      <View
        style={{height: 48, alignItems: 'center', justifyContent: 'center'}}>
        {mode === 'month' ? (
          <MonthSwitcher month={month} onChange={setMonth} hideArrows />
        ) : (
          <Text variant="bodyStrong" accessibilityRole="header">
            {label}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Period: ${
            MODES.find(m => m.value === mode)?.label
          }`}
          onPress={() => setMenu(true)}
          style={{
            position: 'absolute',
            right: 12,
            height: 36,
            paddingHorizontal: 12,
            borderRadius: 18,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: t.colors.surface,
          }}>
          <Text variant="caption" color="tealText">
            {MODES.find(m => m.value === mode)?.label}
          </Text>
          <Icon
            name="chevD"
            size={14}
            color={t.colors.tealText}
            strokeWidth={2.5}
          />
        </Pressable>
      </View>
      {mode === 'custom' ? (
        <View
          style={{
            flexDirection: 'row',
            gap: 10,
            paddingHorizontal: 16,
            paddingBottom: 8,
          }}>
          {(['start', 'end'] as const).map(k => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityLabel={`${k === 'start' ? 'From' : 'To'} ${
                custom[k]
              }`}
              onPress={() => setPicking(k)}
              style={{
                flex: 1,
                minHeight: 44,
                justifyContent: 'center',
                paddingHorizontal: 12,
                borderRadius: t.radii.md,
                backgroundColor: t.colors.surface,
              }}>
              <Text variant="micro" color="ink2">
                {k === 'start' ? 'From' : 'To'}
              </Text>
              <Text variant="bodyStrong">{custom[k]}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={{flex: 1}} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {w > 0 && paged ? (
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
                step(idx - 1);
              }
            }}>
            {[-1, 0, 1].map(d => (
              <View key={d} style={{width: w}}>
                {page(d)}
              </View>
            ))}
          </ScrollView>
        ) : (
          page(0)
        )}
      </View>
      <BottomSheet
        visible={menu}
        title="Period"
        onClose={() => setMenu(false)}
        scroll={false}>
        <View style={{paddingBottom: 8}}>
          {MODES.map(m => (
            <Pressable
              key={m.value}
              accessibilityRole="button"
              accessibilityState={{selected: m.value === mode}}
              onPress={() => {
                setMode(m.value);
                setMenu(false);
                if (m.value === 'week' || m.value === 'year') {
                  setAnchor(todayLocal());
                }
              }}
              style={{
                minHeight: 52,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                backgroundColor:
                  m.value === mode ? t.colors.tealSoft : 'transparent',
              }}>
              <Text variant="body">{m.label}</Text>
              {m.value === mode ? (
                <Icon
                  name="check"
                  size={18}
                  color={t.colors.tealText}
                  strokeWidth={2.5}
                />
              ) : null}
            </Pressable>
          ))}
        </View>
      </BottomSheet>
      <DateSheet
        visible={picking !== null}
        day={picking ? custom[picking] : custom.start}
        weekStartDay={weekStartDay}
        onClose={() => setPicking(null)}
        onSelect={d => {
          if (picking === 'start') {
            setCustom({start: d, end: d > custom.end ? d : custom.end});
          } else if (picking === 'end') {
            setCustom({start: d < custom.start ? d : custom.start, end: d});
          }
          setPicking(null);
        }}
      />
    </Screen>
  );
}
