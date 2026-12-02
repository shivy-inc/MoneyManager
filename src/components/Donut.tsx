import React from 'react';
import {View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

export interface DonutSegment {
  value: number;
  color: string;
}

const R = 58;
const CC = 2 * Math.PI * R;

/** Hand-drawn donut (maths ported from Stats.dc.html). */
export function Donut({
  segments,
  label,
  total,
  size = 168,
}: {
  segments: DonutSegment[];
  label: string;
  total: string;
  size?: number;
}): React.JSX.Element {
  const t = useTheme();
  const sum = segments.reduce((s, x) => s + x.value, 0);
  let cum = 0;
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Svg width={size} height={size} viewBox="0 0 160 160">
        <Circle
          cx={80}
          cy={80}
          r={R}
          stroke={t.colors.line2}
          strokeWidth={18}
          fill="none"
        />
        {sum > 0
          ? segments.map((s, i) => {
              const f = s.value / sum;
              const dash = Math.max(f * CC - 2, 0.8);
              const off = -cum * CC;
              cum += f;
              return (
                <Circle
                  key={i}
                  cx={80}
                  cy={80}
                  r={R}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={18}
                  strokeDasharray={`${dash} ${CC}`}
                  strokeDashoffset={off}
                  transform="rotate(-90 80 80)"
                />
              );
            })
          : null}
      </Svg>
      <View style={{position: 'absolute', alignItems: 'center'}}>
        <Text variant="micro" color="ink2">
          {label}
        </Text>
        <Text variant="headline">{total}</Text>
      </View>
    </View>
  );
}
