import React from 'react';
import {Pressable, View} from 'react-native';
import {Icon} from './Icon';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

/** Title + close (×) row for full-screen modal forms. */
export function FormHeader({
  title,
  onClose,
}: {
  title: string;
  onClose: () => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        paddingBottom: 8,
      }}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        hitSlop={10}>
        <Icon name="close" size={22} color={t.colors.ink2} strokeWidth={2.25} />
      </Pressable>
    </View>
  );
}
