import React from 'react';
import {Pressable, View} from 'react-native';
import {Icon} from './Icon';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

/** Labelled form field that opens a picker sheet ("Select category" when empty). */
export function PickerField({
  label,
  value,
  onPress,
  left,
  sub,
}: {
  label: string;
  value: string;
  onPress: () => void;
  left?: React.ReactNode;
  sub?: string;
}): React.JSX.Element {
  const t = useTheme();
  return (
    <View style={{gap: 6}}>
      <Text variant="caption" color="ink2">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'not set'}`}
        onPress={onPress}
        style={{
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          backgroundColor: t.colors.surface,
          borderWidth: 1,
          borderColor: t.colors.line,
          borderRadius: t.radii.md,
        }}>
        {left}
        <View style={{flex: 1}}>
          <Text variant="body" color={value ? 'ink' : 'ink3'}>
            {value || `Select ${label.toLowerCase()}`}
          </Text>
          {sub ? (
            <Text variant="footnote" color="ink2">
              {sub}
            </Text>
          ) : null}
        </View>
        <Icon name="chevD" size={18} color={t.colors.ink3} />
      </Pressable>
    </View>
  );
}
