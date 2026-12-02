import React, {useMemo} from 'react';
import {FlatList, Pressable, ScrollView, TextInput, View} from 'react-native';
import {Card} from '~/components/Card';
import {BudgetBar} from '~/components/BudgetBar';
import {DayHeader} from '~/components/DayHeader';
import {EmptyState} from '~/components/EmptyState';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {TxRow} from '~/components/TxRow';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';
import {
  DayGroup,
  TxLite,
  capStatus,
  formatMoney,
  groupByDay,
  shiftMonth,
  todayLocal,
} from '~/domain';
import {useData} from '~/stores/data';
import {
  useFilteredMonth,
  useMonthTotals,
  useMonthTransactions,
} from '~/stores/hooks';
import {useUi} from '~/stores/ui';

type Item =
  | {kind: 'head'; group: DayGroup}
  | {kind: 'tx'; tx: TxLite; first: boolean; last: boolean};

export function SummaryCards(): React.JSX.Element {
  const t = useTheme();
  const open = useUi(s => s.summaryOpen);
  const setOpen = useUi(s => s.setSummaryOpen);
  const {income, expense, net} = useMonthTotals();
  const budget = useData(s => s.appSettings.monthlyBudgetMinor);
  const ratio = budget ? expense / budget : 0;
  const status = budget ? capStatus(expense, budget) : 'none';
  const left = budget ? budget - expense : 0;
  const mini = (
    label: string,
    value: string,
    icon: string,
    fg: string,
    bg: string,
    valueColor: string,
  ) => (
    <Card
      style={{
        flex: 1,
        minHeight: 52,
        paddingHorizontal: 12,
        paddingVertical: 8,
        justifyContent: 'center',
        gap: 2,
      }}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
        <View
          style={{
            width: 18,
            height: 18,
            borderRadius: 6,
            backgroundColor: bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name={icon} size={12} color={fg} strokeWidth={3} />
        </View>
        <Text variant="caption" color="ink2">
          {label}
        </Text>
      </View>
      <Text
        variant="bodyStrong"
        color={valueColor}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {value}
      </Text>
    </Card>
  );
  const cards = (
    <View style={{flexDirection: 'row', gap: 10, alignItems: 'stretch'}}>
      <Card
        style={{
          flex: 1.35,
          paddingHorizontal: 14,
          paddingVertical: 10,
          gap: 2,
          justifyContent: 'center',
        }}>
        <Text
          variant="micro"
          color="ink2"
          style={{textTransform: 'uppercase', letterSpacing: 0.6}}>
          Balance · net
        </Text>
        <Text variant="title" numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(net)}
        </Text>
        {budget ? (
          <>
            <View style={{marginTop: 8}}>
              <BudgetBar ratio={ratio} status={status} />
            </View>
            <Text
              variant="caption"
              color={status === 'over' ? 'redText' : 'ink2'}>
              {left >= 0
                ? `${formatMoney(left, {
                    trimZeros: true,
                  })} left of ${formatMoney(budget, {trimZeros: true})} budget`
                : `Over budget by ${formatMoney(-left, {trimZeros: true})}`}
            </Text>
          </>
        ) : null}
      </Card>
      <View style={{flex: 1, gap: 8}}>
        {mini(
          'Income',
          formatMoney(income),
          'arrowUp',
          t.colors.blue,
          t.colors.blueSoft,
          t.colors.blue,
        )}
        {mini(
          'Expense',
          formatMoney(expense),
          'arrowDown',
          t.colors.redText,
          t.colors.redSoft,
          t.colors.ink,
        )}
      </View>
    </View>
  );
  return (
    <View style={{gap: 8}}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? 'Collapse summary' : 'Expand summary'}
        accessibilityState={{expanded: open}}
        onPress={() => setOpen(!open)}
        style={{
          minHeight: 44,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          backgroundColor: t.colors.surface,
          borderRadius: t.radii.card,
        }}>
        <Text variant="subhead" color="ink2">
          {open ? 'Summary' : `Balance · ${formatMoney(net)}`}
        </Text>
        <Icon
          name={open ? 'chevU' : 'chevD'}
          size={18}
          color={t.colors.ink2}
          strokeWidth={2.25}
        />
      </Pressable>
      {open ? cards : null}
    </View>
  );
}

export function DailyHeader(): React.JSX.Element {
  const t = useTheme();
  const filtered = useFilteredMonth();
  const {search, searchOpen, setSearch, setSearchOpen} = useUi();
  return (
    <View style={{gap: 12, paddingBottom: 4, paddingHorizontal: 16}}>
      {searchOpen ? (
        <View
          style={{
            height: 44,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingLeft: 12,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.teal,
            borderRadius: t.radii.md,
          }}>
          <Icon
            name="search"
            size={17}
            color={t.colors.ink2}
            strokeWidth={2.25}
          />
          <TextInput
            autoFocus
            accessibilityLabel="Search transactions"
            placeholder="Search transactions"
            placeholderTextColor={t.colors.ink3}
            value={search}
            onChangeText={setSearch}
            style={[t.typography.subhead, {flex: 1, color: t.colors.ink}]}
          />
          <Text variant="caption" color="ink2">
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setSearchOpen(false)}
            style={{
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon
              name="close"
              size={16}
              color={t.colors.ink2}
              strokeWidth={2.25}
            />
          </Pressable>
        </View>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 4,
          marginTop: -4,
        }}>
        <Text
          variant="micro"
          color="ink2"
          style={{textTransform: 'uppercase', letterSpacing: 0.6}}>
          Transactions
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search"
          accessibilityState={{selected: searchOpen}}
          onPress={() => setSearchOpen(!searchOpen)}
          style={{
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon
            name="search"
            size={20}
            color={searchOpen ? t.colors.tealText : t.colors.ink}
            strokeWidth={2.25}
          />
        </Pressable>
      </View>
    </View>
  );
}

/** One month's transactions, grouped by day. */
function MonthList({month}: {month: string}): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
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
      keyExtractor={(it, i) =>
        it.kind === 'head' ? `h${it.group.day}` : `t${it.tx.id}-${i}`
      }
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
                ? 'No transactions this month. Add one to get started.'
                : 'Try a different search.'
            }
            action={monthTx.length === 0 ? 'Add transaction' : undefined}
            onAction={() => nav.navigate('TxEdit', {day: todayLocal()})}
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
            <TxRow
              tx={item.tx}
              onPress={() =>
                nav.navigate('TxEdit', {transactionId: item.tx.id})
              }
            />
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
