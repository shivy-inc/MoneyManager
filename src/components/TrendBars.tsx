import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';
import {shortMonth} from '~/domain';

export interface TrendPoint {
  month: string;
  totalMinor: number;
  label?: string;
}

/** 12-month bars with optional dashed cap line; tap a bar to select the month. */
export function TrendBars({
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
  const max = Math.max(1, capMinor ?? 0, ...data.map(d => d.totalMinor));
  const capY = capMinor ? (capMinor / max) * height : null;
  return (
    <View>
      <View
        style={{height, flexDirection: 'row', alignItems: 'flex-end', gap: 4}}>
        {data.map(d => {
          const on = d.month === selected;
          const h = Math.max(
            (d.totalMinor / max) * height,
            d.totalMinor > 0 ? 3 : 1,
          );
          return (
            <Pressable
              key={d.month}
              accessibilityRole="button"
              accessibilityLabel={`${d.month}, ${d.totalMinor / 100} rupees`}
              accessibilityState={{selected: on}}
              onPress={() => onSelect(d.month)}
              style={{flex: 1, height, justifyContent: 'flex-end'}}>
              <View
                style={{
                  height: h,
                  borderRadius: 4,
                  backgroundColor: on ? color : color + '66',
                }}
              />
            </Pressable>
          );
        })}
        {capY !== null ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: capY,
              borderTopWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: t.colors.red,
            }}
          />
        ) : null}
      </View>
      <View style={{flexDirection: 'row', gap: 4, marginTop: 6}}>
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
