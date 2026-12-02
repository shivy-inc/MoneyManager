import React from 'react';
import {Pressable, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';
import {Icon} from './Icon';

export interface SegOption<T extends string> {
  value: T;
  label: string;
  icon?: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        height: 44,
        padding: 3,
        flexDirection: 'row',
        gap: 3,
        backgroundColor: t.colors.line2,
        borderRadius: t.radii.md,
      }}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{selected: on}}
            onPress={() => onChange(o.value)}
            style={{
              flex: 1,
              borderRadius: t.radii.sm,
              backgroundColor: on ? t.colors.surface : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 6,
            }}>
            {o.icon ? (
              <Icon
                name={o.icon}
                size={15}
                color={on ? t.colors.ink : t.colors.ink2}
              />
            ) : null}
            <Text
              variant="subhead"
              color={on ? 'ink' : 'ink2'}
              style={{fontWeight: t.fonts.semibold}}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
