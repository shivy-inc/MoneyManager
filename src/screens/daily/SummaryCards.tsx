import React from 'react';
import {Pressable, View} from 'react-native';
import {Card} from '~/components/Card';
import {BudgetBar} from '~/components/BudgetBar';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {capStatus, formatMoney} from '~/domain';
import {useData} from '~/stores/data';
import {useMonthTotals} from '~/stores/hooks';
import {useUi} from '~/stores/ui';

export function SummaryCards(): React.JSX.Element {
  const t = useTheme();
  const open = useUi(s => s.summaryOpen);
  const setOpen = useUi(s => s.setSummaryOpen);
  const {income, expense, carry, balance} = useMonthTotals();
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
          Balance
        </Text>
        <Text variant="title" numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(balance)}
        </Text>
        <Text variant="caption" color="ink2">
          {`Brought forward ${formatMoney(carry)}`}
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
          {open ? 'Summary' : `Balance · ${formatMoney(balance)}`}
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
