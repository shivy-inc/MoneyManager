import React from 'react';
import {Pressable, View} from 'react-native';
import {Icon} from '~/components/Icon';
import {Text} from '~/components/Text';
import {useTheme} from '~/layout/ThemeProvider';
import {currencyInfo} from '~/domain';

/** Round badge showing a currency symbol. */
export function CurrencyBadge({
  code,
  active,
}: {
  code: string;
  active?: boolean;
}): React.JSX.Element {
  const t = useTheme();
  const sym = currencyInfo(code).symbol.trim();
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? t.colors.tealSoft : t.colors.surface2,
      }}>
      <Text
        variant={sym.length > 2 ? 'footnote' : 'headline'}
        color={active ? 'tealText' : 'ink2'}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {sym}
      </Text>
    </View>
  );
}

export function CurrencyRow({
  code,
  subtitle,
  active,
  right,
  onPress,
}: {
  code: string;
  subtitle?: string;
  active?: boolean;
  right?: React.ReactNode;
  onPress: () => void;
}): React.JSX.Element {
  const t = useTheme();
  const info = currencyInfo(code);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${info.name}${subtitle ? `, ${subtitle}` : ''}`}
      onPress={onPress}
      style={({pressed}) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 60,
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: pressed ? t.colors.surface2 : 'transparent',
      })}>
      <CurrencyBadge code={code} active={active} />
      <View style={{flex: 1}}>
        <Text variant="bodyStrong">{info.name}</Text>
        <Text variant="footnote" color="ink2">
          {subtitle ?? info.code}
        </Text>
      </View>
      {right ?? <Icon name="chevR" size={18} color={t.colors.ink3} />}
    </Pressable>
  );
}
