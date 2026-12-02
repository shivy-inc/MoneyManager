import React from 'react';
import {Pressable, View} from 'react-native';
import {Card} from '../Card';
import {IconTile} from '../IconTile';
import {Text} from '../Text';
import {useTheme} from '~/layout/ThemeProvider';

export const COLS = 3;

/** Picker tile — same look as the Categories screen grid (card + icon tile + name). */
export function GridCell({
  label,
  icon,
  color,
  sub,
  selected,
  onPress,
}: {
  label: string;
  icon: string;
  color: string;
  sub?: string;
  selected: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sub ? `${label}, ${sub}` : label}
      accessibilityState={{selected}}
      onPress={onPress}
      style={{width: `${100 / COLS - 2.4}%`}}>
      <Card
        style={{
          minHeight: 96,
          padding: 8,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          borderWidth: 1.5,
          borderColor: selected ? t.colors.teal : 'transparent',
          backgroundColor: selected ? t.colors.tealSoft : t.colors.surface2,
        }}>
        <IconTile icon={icon} color={color} size={32} />
        <Text
          variant="subhead"
          color={selected ? 'tealText' : 'ink'}
          numberOfLines={2}
          style={{textAlign: 'center'}}>
          {label}
        </Text>
        {sub ? (
          <Text variant="micro" color="ink2">
            {sub}
          </Text>
        ) : null}
      </Card>
    </Pressable>
  );
}

export function Grid({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        paddingHorizontal: 16,
        paddingBottom: 16,
      }}>
      {children}
    </View>
  );
}
