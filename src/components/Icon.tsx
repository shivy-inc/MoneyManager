import React from 'react';
import Svg, {Path} from 'react-native-svg';
import {ICON_PATHS} from '~/constants/iconPaths';

interface Props {
  name: string;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export function Icon({
  name,
  size = 24,
  color,
  strokeWidth = 1.8,
}: Props): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={ICON_PATHS[name] ?? ICON_PATHS.grid}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
