import React from 'react';
import {Pressable, StyleProp, ViewStyle} from 'react-native';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

type Kind = 'primary' | 'secondary' | 'danger' | 'ghost';

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: Kind;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}): React.JSX.Element {
  const t = useTheme();
  const c = t.colors;
  const bg =
    kind === 'primary'
      ? c.primary
      : kind === 'danger'
      ? c.danger
      : kind === 'secondary'
      ? c.surface2
      : 'transparent';
  const fg =
    kind === 'primary'
      ? c.onPrimary
      : kind === 'danger'
      ? c.onDanger
      : kind === 'ghost'
      ? c.tealText
      : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{disabled: !!disabled}}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          minHeight: 48,
          borderRadius: t.radii.md,
          paddingHorizontal: 16,
          backgroundColor: bg,
          borderWidth: kind === 'secondary' ? 1 : 0,
          borderColor: c.line,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}>
      <Text variant="bodyStrong" color={fg}>
        {label}
      </Text>
    </Pressable>
  );
}
