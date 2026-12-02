import React from 'react';
import {Pressable, View} from 'react-native';
import {Icon} from './Icon';
import {useTheme} from '~/layout/ThemeProvider';
import {useNav} from '~/layout/useNav';

/** Raised round "Scan & pay" button in the middle of the tab bar. */
export function ScanTabButton(): React.JSX.Element {
  const t = useTheme();
  const nav = useNav();
  return (
    <View style={{flex: 1, alignItems: 'center'}}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Scan QR code to pay"
        onPress={() => nav.navigate('ScanQr')}
        style={({pressed}) => ({
          width: 60,
          height: 60,
          marginTop: -18,
          borderRadius: 30,
          backgroundColor: t.colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 4,
          borderColor: t.colors.surface,
          opacity: pressed ? 0.85 : 1,
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 8,
          shadowOffset: {width: 0, height: 3},
        })}>
        <Icon name="qr" size={28} color={t.colors.onPrimary} strokeWidth={2} />
      </Pressable>
    </View>
  );
}
