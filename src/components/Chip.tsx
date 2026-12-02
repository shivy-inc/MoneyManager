import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {tint} from '~/constants/tokens';
import {useTheme} from '~/layout/ThemeProvider';

export function Chip({
  label,
  color,
  on,
  onPress,
}: {
  label: string;
  color: string;
  on: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{selected: on}}
      onPress={onPress}
      style={{
        height: 32,
        paddingHorizontal: 12,
        borderRadius: t.radii.pill,
        borderWidth: 1,
        borderColor: on ? color + '59' : t.colors.line,
        backgroundColor: on ? tint(color, t.scheme) : 'transparent',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}>
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: on ? color : t.colors.ink3,
        }}
      />
      <Text variant="caption" color={on ? 'ink' : 'ink2'}>
        {label}
      </Text>
    </Pressable>
  );
}
