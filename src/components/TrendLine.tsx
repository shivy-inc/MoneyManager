import React, {useEffect, useRef} from 'react';
import {Pressable, ScrollView, View} from 'react-native';
import Svg, {Circle, Line, Path} from 'react-native-svg';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';
import {formatMoney, shortMonth} from '~/domain';
import type {TrendPoint} from './TrendBars';

const COL_W = 64;
const TOP = 30; // room for the value label above the highest point

/**
 * Scrollable 12-month line chart: thick line, a value label above every point, month names
 * below, selected month drawn as a ringed dot. Tap a column to select the month.
 */
export function TrendLine({
  data,
  selected,
  onSelect,
  color,
  capMinor,
  height = 150,
}: {
  data: TrendPoint[];
  selected: string;
  onSelect: (month: string) => void;
  color: string;
  capMinor?: number | null;
  height?: number;
}): React.JSX.Element {
  const t = useTheme();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const w = COL_W * data.length;
  const plotH = height - TOP - 12;
  const max = Math.max(1, capMinor ?? 0, ...data.map(d => d.totalMinor));
  const x = (i: number) => COL_W * i + COL_W / 2;
  const y = (v: number) => TOP + (1 - v / max) * plotH;
  const line = data
    .map(
      (d, i) =>
        `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.totalMinor).toFixed(1)}`,
    )
    .join(' ');
  const selIdx = Math.max(
    0,
    data.findIndex(d => d.month === selected),
  );

  // keep the selected month in view
  useEffect(() => {
    scroll.current?.scrollTo({
      x: Math.max(0, x(selIdx) - 160),
      animated: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{
        backgroundColor: t.colors.surface2,
        borderRadius: t.radii.md,
      }}>
      <View style={{width: w, paddingBottom: 8}}>
        <View style={{height}}>
          <Svg width={w} height={height}>
            <Line
              x1={0}
              x2={w}
              y1={y(0)}
              y2={y(0)}
              stroke={t.colors.line}
              strokeWidth={1}
            />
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
              strokeWidth={4}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {data.map((d, i) => {
              const on = d.month === selected;
              return (
                <Circle
                  key={d.month}
                  cx={x(i)}
                  cy={y(d.totalMinor)}
                  r={on ? 8 : 6}
                  fill={color}
                />
              );
            })}
            <Circle
              cx={x(selIdx)}
              cy={y(data[selIdx]?.totalMinor ?? 0)}
              r={3.5}
              fill="#FFFFFF"
            />
          </Svg>
          {data.map((d, i) => (
            <Text
              key={`l${d.month}`}
              variant="micro"
              color={d.month === selected ? 'ink' : 'ink2'}
              numberOfLines={1}
              style={{
                position: 'absolute',
                left: COL_W * i,
                width: COL_W,
                textAlign: 'center',
                top: Math.max(0, y(d.totalMinor) - 24),
              }}>
              {formatMoney(d.totalMinor, {symbol: false})}
            </Text>
          ))}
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
                style={{width: COL_W}}
              />
            ))}
          </View>
        </View>
        <View style={{flexDirection: 'row', marginTop: 4}}>
          {data.map(d => (
            <Text
              key={d.month}
              variant="caption"
              color={d.month === selected ? 'ink' : 'ink2'}
              style={{width: COL_W, textAlign: 'center'}}>
              {d.label ?? shortMonth(d.month)}
            </Text>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
