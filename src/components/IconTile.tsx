import React from 'react';
import {Image, View} from 'react-native';
import {Icon} from './Icon';
import {tint} from '~/constants/tokens';
import {useTheme} from '~/layout/ThemeProvider';

/** A custom picture (stored as a data URI in the icon field) instead of a named icon. */
export const isImageIcon = (icon: string | null | undefined): boolean =>
  !!icon && icon.startsWith('data:image/');

/** Rounded tile: icon in accent colour on accent + alpha tint, or the custom picture. */
export function IconTile({
  icon,
  color,
  size = 40,
}: {
  icon: string;
  color: string;
  size?: number;
}): React.JSX.Element {
  const t = useTheme();
  if (isImageIcon(icon)) {
    return (
      <Image
        source={{uri: icon}}
        accessibilityIgnoresInvertColors
        style={{width: size, height: size, borderRadius: size * 0.3}}
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: tint(color, t.scheme),
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={icon} color={color} size={size * 0.5} />
    </View>
  );
}
