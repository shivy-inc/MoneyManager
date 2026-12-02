import React from 'react';
import {TextInput, TextInputProps, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from '~/layout/ThemeProvider';

export function TextField({
  label,
  ...rest
}: TextInputProps & {label?: string}): React.JSX.Element {
  const t = useTheme();
  return (
    <View style={{gap: 6}}>
      {label ? (
        <Text variant="caption" color="ink2">
          {label}
        </Text>
      ) : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.colors.ink3}
        // Single-line fields get the ✓/Done key and close the keyboard; multiline keeps Enter.
        returnKeyType={rest.multiline ? 'default' : 'done'}
        submitBehavior={rest.multiline ? 'newline' : 'blurAndSubmit'}
        {...rest}
        style={[
          t.typography.body,
          {
            minHeight: 44,
            paddingHorizontal: 12,
            color: t.colors.ink,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.line,
            borderRadius: t.radii.md,
          },
          rest.style,
        ]}
      />
    </View>
  );
}
