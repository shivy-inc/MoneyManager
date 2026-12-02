import React, {useState} from 'react';
import {View} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

export interface DonutSegment {
  value: number;
  color: string;
  /** Shown in the centre when this segment is tapped. */
  name?: string;
  amount?: string;
}

const C = 80;
const R = 58;
const SW = 18;

const pt = (a: number, r: number) => [C + r * Math.cos(a), C + r * Math.sin(a)];

/** Donut; tap a segment to show its name, amount and share in the centre (tap again to clear). */
export function Donut({
  segments,
  label,
  total,
  size = 190,
}: {
  segments: DonutSegment[];
  label: string;
  total: string;
  size?: number;
}): React.JSX.Element {
  const t = useTheme();
  const [sel, setSel] = useState<number | null>(null);
  const sum = segments.reduce((s, x) => s + x.value, 0);
  const active = sel !== null && sel < segments.length ? segments[sel] : null;
  let acc = -Math.PI / 2;
  const arcs = segments.map((s, i) => {
    const f = sum ? s.value / sum : 0;
    const a0 = acc;
    acc += f * 2 * Math.PI;
    return {i, f, a0, a1: acc};
  });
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
          cx={C}
          cy={C}
          r={R}
          stroke={t.colors.line2}
          strokeWidth={SW}
          fill="none"
        />
        {arcs.length === 1 && arcs[0].f > 0 ? (
          <Circle
            cx={C}
            cy={C}
            r={R}
            fill="none"
            stroke={segments[0].color}
            strokeWidth={sel === 0 ? SW + 6 : SW}
            onPress={() => setSel(sel === 0 ? null : 0)}
          />
        ) : (
          arcs.map(a => {
            if (a.f <= 0) {
              return null;
            }
            const gap = a.f > 0.02 ? 0.012 : 0;
            const [x0, y0] = pt(a.a0 + gap, R);
            const [x1, y1] = pt(a.a1 - gap, R);
            return (
              <Path
                key={a.i}
                d={`M${x0} ${y0}A${R} ${R} 0 ${
                  a.f > 0.5 ? 1 : 0
                } 1 ${x1} ${y1}`}
                fill="none"
                stroke={segments[a.i].color}
                strokeWidth={sel === a.i ? SW + 6 : SW}
                strokeLinecap="butt"
                opacity={sel === null || sel === a.i ? 1 : 0.45}
                onPress={() => setSel(sel === a.i ? null : a.i)}
              />
            );
          })
        )}
      </Svg>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          alignItems: 'center',
          maxWidth: size * 0.55,
        }}>
        {active ? (
          <>
            <Text
              variant="caption"
              color="ink2"
              numberOfLines={2}
              style={{textAlign: 'center'}}>
              {active.name}
            </Text>
            <Text variant="bodyStrong" numberOfLines={1} adjustsFontSizeToFit>
              {active.amount}
            </Text>
            <Text variant="caption" color="ink2">
              {sum ? ((active.value / sum) * 100).toFixed(1) : '0.0'} %
            </Text>
          </>
        ) : (
          <>
            <Text variant="micro" color="ink2">
              {label}
            </Text>
            <Text variant="headline" numberOfLines={1} adjustsFontSizeToFit>
              {total}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}
