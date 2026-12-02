import React from 'react';
import {Pressable, View} from 'react-native';
import {IconTile} from './IconTile';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

/**
 * Stats list row, styled like the Daily rows: icon tile, name + subtitle, amount.
 * The share is shown in the subtitle ("37% · 4 transactions").
 */
export function PercentRow({
  percent,
  color,
  icon = 'spark',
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
  icon?: string;
  name: string;
  amount: string;
  amountColor?: string;
  sub?: string;
  subColor?: string;
  last?: boolean;
  onPress?: () => void;
}): React.JSX.Element {
  const t = useTheme();
  const pct = percent > 0 && percent < 1 ? '<1' : String(Math.round(percent));
  return (
    <View>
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
          paddingVertical: 8,
          paddingHorizontal: 14,
        }}>
        <IconTile icon={icon} color={color} />
        <View style={{flex: 1}}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {name}
          </Text>
          <Text
            variant="footnote"
            color={sub ? subColor : 'ink2'}
            numberOfLines={1}>
            {pct}%{sub ? ` · ${sub}` : ''}
          </Text>
        </View>
        <Text variant="amount" color={amountColor}>
          {amount}
        </Text>
      </Pressable>
      {!last ? (
        <View
          style={{height: 1, backgroundColor: t.colors.line2, marginLeft: 66}}
        />
      ) : null}
    </View>
  );
}

/** Rounded surface that holds a run of rows (same shape as the Daily day cards). */
export function RowGroup({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <View
      style={{
        marginHorizontal: 16,
        backgroundColor: t.colors.surface,
        borderRadius: t.radii.card,
        overflow: 'hidden',
      }}>
      {children}
    </View>
  );
}
