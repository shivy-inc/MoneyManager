import React from 'react';
import {View} from 'react-native';
import {Icon} from './Icon';
import {tint} from '~/constants/tokens';
import {useTheme} from '~/layout/ThemeProvider';

/** Rounded tile: icon in accent colour on accent + alpha tint. */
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
