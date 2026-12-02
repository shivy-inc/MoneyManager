import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

/** Read-only amount box that opens the AmountPad (no system keyboard). */
export function AmountField({
  label = 'Amount',
  value,
  currency,
  active,
  invalid,
  color,
  onPress,
}: {
  label?: string;
  value: string;
  currency: string;
  active: boolean;
  invalid?: boolean;
  color?: string;
  onPress: () => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <View style={{gap: 6}}>
      <Text variant="caption" color="ink2">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'not set'}`}
        accessibilityHint="Opens the amount keypad"
        onPress={onPress}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 56,
          paddingHorizontal: 12,
          backgroundColor: t.colors.surface,
          borderWidth: active || invalid ? 1.5 : 1,
          borderColor: invalid
            ? t.colors.red
            : active
            ? t.colors.teal
            : t.colors.line,
          borderRadius: t.radii.md,
          gap: 8,
        }}>
        <Text variant="headline" color="ink2">
          ₹
        </Text>
        <Text
          variant="display"
          numberOfLines={1}
          adjustsFontSizeToFit
          color={value ? color ?? 'ink' : 'ink3'}
          style={{flex: 1, fontVariant: ['tabular-nums']}}>
          {value || '0'}
        </Text>
        <Text variant="caption" color="ink2">
          {currency}
        </Text>
      </Pressable>
    </View>
  );
}
