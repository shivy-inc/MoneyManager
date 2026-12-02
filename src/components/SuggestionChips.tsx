import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

/** Tappable suggestion chips (e.g. past descriptions under a text field). */
export function SuggestionChips({
  items,
  onPick,
}: {
  items: string[];
  onPick: (s: string) => void;
}): React.JSX.Element | null {
  const t = useTheme();
  if (!items.length) {
    return null;
  }
  return (
    <View
      style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8}}>
      {items.map(s => (
        <Pressable
          key={s}
          accessibilityRole="button"
          onPress={() => onPick(s)}
          style={{
            minHeight: 36,
            justifyContent: 'center',
            paddingHorizontal: 12,
            borderRadius: 18,
            backgroundColor: t.colors.tealSoft,
          }}>
          <Text variant="callout" color="tealText">
            {s}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
