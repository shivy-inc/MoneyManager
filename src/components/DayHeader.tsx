import React from 'react';
import {View} from 'react-native';
import {Text} from './Text';
import {formatMoney, dayLabel} from '~/domain';

export function DayHeader({
  day,
  income,
  expense,
}: {
  day: string;
  income: number;
  expense: number;
}): React.JSX.Element {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
        paddingTop: 14,
        paddingBottom: 6,
      }}>
      <Text variant="caption" color="ink2">
        {dayLabel(day)}
      </Text>
      <View style={{flexDirection: 'row', gap: 10}}>
        {income > 0 ? (
          <Text variant="caption" color="blue">
            {formatMoney(income, {signed: true})}
          </Text>
        ) : null}
        {expense > 0 ? (
          <Text variant="caption" color="ink2">
            {formatMoney(-expense)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
