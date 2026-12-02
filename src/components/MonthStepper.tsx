import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

/** "Repeats every [−] N months [+]" (1–12). */
export function MonthStepper({
  every,
  onChange,
}: {
  every: number;
  onChange: (n: number) => void;
}): React.JSX.Element {
  const t = useTheme();
  const btn = (label: string, glyph: string, next: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onChange(next)}
      style={{
        width: 44,
        height: 44,
        borderRadius: 10,
        backgroundColor: t.colors.surface2,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text variant="headline">{glyph}</Text>
    </Pressable>
  );
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
      <Text variant="callout" color="ink2" style={{flex: 1}}>
        Repeats every
      </Text>
      {btn('Fewer months', '−', Math.max(1, every - 1))}
      <Text variant="bodyStrong">
        {every} month{every > 1 ? 's' : ''}
      </Text>
      {btn('More months', '+', Math.min(12, every + 1))}
    </View>
  );
}
