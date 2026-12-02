import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

/** Full-width list row: coloured percent badge, name, amount (stats lists). */
export function PercentRow({
  percent,
  color,
  name,
  amount,
  amountColor = 'ink',
  sub,
  subColor = 'ink2',
  last,
  onPress,
}: {
  percent: number;
  color: string;
  name: string;
  amount: string;
  amountColor?: string;
  sub?: string;
  subColor?: string;
  last?: boolean;
  onPress?: () => void;
}): React.JSX.Element {
  const t = useTheme();
  const pct = Math.round(percent);
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${name}, ${amount}, ${pct} percent`}
      disabled={!onPress}
      onPress={onPress}
      style={{
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: t.colors.line2,
      }}>
      <View
        style={{
          width: 52,
          height: 30,
          borderRadius: 6,
          backgroundColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Text variant="subhead" color="#1C1C1E" style={{fontWeight: '500'}}>
          {pct}%
        </Text>
      </View>
      <View style={{flex: 1}}>
        <Text variant="body" numberOfLines={1}>
          {name}
        </Text>
        {sub ? (
          <Text variant="footnote" color={subColor} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
      <Text variant="amount" color={amountColor}>
        {amount}
      </Text>
    </Pressable>
  );
}
