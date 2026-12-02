import React from 'react';
import {View} from 'react-native';
import {Segmented} from './Segmented';
import {TrendLine} from './TrendLine';
import type {TrendBucket, TrendMode} from '~/domain';

/** Week / Month / Year switch above a scrollable line graph. */
export function TrendPanel({
  mode,
  onMode,
  buckets,
  selectedKey,
  onSelect,
  color,
  capMinor,
  height,
}: {
  mode: TrendMode;
  onMode: (m: TrendMode) => void;
  buckets: TrendBucket[];
  selectedKey: string;
  onSelect: (key: string) => void;
  color: string;
  capMinor?: number | null;
  height?: number;
}): React.JSX.Element {
  return (
    <View style={{gap: 10}}>
      <Segmented
        value={mode}
        onChange={onMode}
        options={[
          {value: 'week', label: 'Week'},
          {value: 'month', label: 'Month'},
          {value: 'year', label: 'Year'},
        ]}
      />
      <TrendLine
        key={mode}
        data={buckets}
        selected={selectedKey}
        onSelect={onSelect}
        color={color}
        capMinor={mode === 'month' ? capMinor : null}
        height={height}
      />
    </View>
  );
}
