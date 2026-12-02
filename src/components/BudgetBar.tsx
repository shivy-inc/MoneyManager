import React from 'react';
import {View} from 'react-native';
import {useTheme} from '~/layout/ThemeProvider';
import type {CapStatus} from '~/domain';

/** Progress bar; colour follows cap status (under = coral, near = amber, over = red). */
export function BudgetBar({
  ratio,
  status = 'under',
  height = 6,
}: {
  ratio: number;
  status?: CapStatus;
  height?: number;
}): React.JSX.Element {
  const t = useTheme();
  const fill =
    status === 'over'
      ? t.colors.red
      : status === 'near'
      ? t.colors.amber
      : t.colors.teal;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(Math.min(ratio, 1) * 100),
      }}
      style={{
        height,
        borderRadius: 999,
        backgroundColor: t.colors.line2,
        overflow: 'hidden',
      }}>
      <View
        style={{
          width: `${Math.min(Math.max(ratio, 0), 1) * 100}%`,
          height,
          borderRadius: 999,
          backgroundColor: fill,
        }}
      />
    </View>
  );
}
