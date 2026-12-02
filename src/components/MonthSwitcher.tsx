import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {Icon} from './Icon';
import {useTheme} from '~/layout/ThemeProvider';
import {monthLabel, shiftMonth} from '~/domain';

export function MonthSwitcher({
  month,
  onChange,
  hideArrows,
}: {
  month: string;
  onChange: (m: string) => void;
  hideArrows?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  const btn = (name: string, label: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onChange(shiftMonth(month, delta))}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={name} size={20} color={t.colors.ink2} strokeWidth={2.25} />
    </Pressable>
  );
  return (
    <View style={{flexDirection: 'row', alignItems: 'center'}}>
      {hideArrows ? null : btn('chevL', 'Previous month', -1)}
      <Text
        variant="bodyStrong"
        accessibilityRole="header"
        style={{minWidth: 132, textAlign: 'center', fontSize: 16}}>
        {monthLabel(month)}
      </Text>
      {hideArrows ? null : btn('chevR', 'Next month', 1)}
    </View>
  );
}
