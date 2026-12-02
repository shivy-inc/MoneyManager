import React from 'react';
import {Pressable} from 'react-native';
import {Icon} from './Icon';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';

/** "+" in the navigation header (design rule: add actions live in the title bar). */
export function HeaderAddButton({
  label,
  screen,
  params,
  onPress,
}: {
  label: string;
  screen?: string;
  params?: object;
  /** Instead of navigating to `screen`. */
  onPress?: () => void;
}): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() =>
        onPress ? onPress() : screen && nav.navigate(screen, params)
      }
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon
        name="plus"
        size={22}
        color={t.colors.tealText}
        strokeWidth={2.25}
      />
    </Pressable>
  );
}
