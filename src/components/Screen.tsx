import React from 'react';
import {View, ViewStyle, StyleProp} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTheme} from '~/layout/ThemeProvider';

/** Root-tab screen container: themed background + top safe area (tab screens draw their own header). */
export function Screen({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}): React.JSX.Element {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        {flex: 1, backgroundColor: t.colors.bg, paddingTop: insets.top},
        style,
      ]}>
      {children}
    </View>
  );
}
