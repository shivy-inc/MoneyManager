import React, {useState} from 'react';
import {Pressable, View} from 'react-native';
import Svg, {Circle, Line, Path} from 'react-native-svg';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';
import {shortMonth} from '~/domain';
import type {TrendPoint} from './TrendBars';

/** 12-month line chart with dashed cap line; tap a point's column to select the month. */
export function TrendLine({
  data,
  selected,
  onSelect,
  color,
  capMinor,
  height = 140,
}: {
  data: TrendPoint[];
  selected: string;
  onSelect: (month: string) => void;
  color: string;
  capMinor?: number | null;
  height?: number;
}): React.JSX.Element {
  const t = useTheme();
  const [w, setW] = useState(0);
  const pad = 8;
  const max = Math.max(1, capMinor ?? 0, ...data.map(d => d.totalMinor));
  const colW = w / data.length;
  const x = (i: number) => colW * i + colW / 2;
  const y = (v: number) => pad + (1 - v / max) * (height - pad * 2);
  const line = data
    .map(
      (d, i) =>
        `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.totalMinor).toFixed(1)}`,
    )
    .join(' ');
  return (
    <View>
      <View style={{height}} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {w > 0 ? (
          <Svg width={w} height={height}>
            {capMinor ? (
              <Line
                x1={0}
                x2={w}
                y1={y(capMinor)}
                y2={y(capMinor)}
                stroke={t.colors.red}
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
            ) : null}
            <Path
              d={line}
              stroke={color}
              strokeWidth={2.5}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {data.map((d, i) => (
              <Circle
                key={d.month}
                cx={x(i)}
                cy={y(d.totalMinor)}
                r={d.month === selected ? 6 : 3}
                fill={d.month === selected ? color : t.colors.surface}
                stroke={color}
                strokeWidth={2}
              />
            ))}
          </Svg>
        ) : null}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            flexDirection: 'row',
          }}>
          {data.map(d => (
            <Pressable
              key={d.month}
              accessibilityRole="button"
              accessibilityLabel={`${d.month}, ${d.totalMinor / 100} rupees`}
              accessibilityState={{selected: d.month === selected}}
              onPress={() => onSelect(d.month)}
              style={{flex: 1}}
            />
          ))}
        </View>
      </View>
      <View style={{flexDirection: 'row', marginTop: 6}}>
        {data.map(d => (
          <Text
            key={d.month}
            variant="micro"
            color={d.month === selected ? 'ink' : 'ink3'}
            style={{flex: 1, textAlign: 'center'}}>
            {shortMonth(d.month).slice(0, 1)}
          </Text>
        ))}
      </View>
    </View>
  );
}
