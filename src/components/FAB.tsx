import React from 'react';
import {Pressable} from 'react-native';
import {Icon} from './Icon';
import {useTheme} from '~/layout/ThemeProvider';

export function FAB({
  onPress,
  label = 'Add transaction',
}: {
  onPress: () => void;
  label?: string;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        position: 'absolute',
        right: 16,
        bottom: 16,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: t.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 8,
        shadowOffset: {width: 0, height: 3},
        elevation: 5,
      }}>
      <Icon
        name="plus"
        color={t.colors.onPrimary}
        size={26}
        strokeWidth={2.4}
      />
    </Pressable>
  );
}
