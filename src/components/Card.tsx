import React from 'react';
import {StyleProp, View, ViewStyle} from 'react-native';
import {useTheme} from '~/layout/ThemeProvider';

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: t.colors.surface,
          borderRadius: t.radii.card,
          shadowColor: t.colors.shadowColor,
          shadowOpacity: t.colors.shadowOpacity,
          shadowRadius: 3,
          shadowOffset: {width: 0, height: 1},
          elevation: 1,
        },
        style,
      ]}>
      {children}
    </View>
  );
}
