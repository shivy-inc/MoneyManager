import React from 'react';
import {View} from 'react-native';
import Svg, {Defs, LinearGradient, Path, Stop} from 'react-native-svg';
import {useTheme} from '~/layout/ThemeProvider';

/** Simple area + line chart for net worth. */
export function LineChart({
  values,
  width = 330,
  height = 110,
}: {
  values: number[];
  width?: number;
  height?: number;
}): React.JSX.Element {
  const t = useTheme();
  const pad = 6;
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const span = max - min || 1;
  const pts = values.map((v, i) => [
    pad + (i / Math.max(values.length - 1, 1)) * (width - pad * 2),
    pad + (1 - (v - min) / span) * (height - pad * 2),
  ]);
  const line = pts
    .map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ');
  const area = `${line} L${pts[pts.length - 1][0].toFixed(
    1,
  )} ${height} L${pts[0][0].toFixed(1)} ${height} Z`;
  return (
    <View accessibilityLabel="Net worth over the last 12 months" accessible>
      <Svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="nw" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t.colors.teal} stopOpacity={0.28} />
            <Stop offset="1" stopColor={t.colors.teal} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={area} fill="url(#nw)" />
        <Path
          d={line}
          stroke={t.colors.teal}
          strokeWidth={2.5}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
