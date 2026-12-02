import React from 'react';
import {Text as RNText, TextProps} from 'react-native';
import {useTheme} from '~/layout/ThemeProvider';
import type {ColorTokens, Theme} from '~/constants/tokens';

interface Props extends TextProps {
  variant?: keyof Theme['typography'];
  color?: keyof ColorTokens | string;
}

/** Themed text with Work Sans + tabular figures from the type scale. */
export function Text({
  variant = 'body',
  color = 'ink',
  style,
  ...rest
}: Props): React.JSX.Element {
  const t = useTheme();
  const resolved =
    (t.colors as unknown as Record<string, string>)[color as string] ?? color;
  return (
    <RNText
      {...rest}
      style={[t.typography[variant], {color: resolved}, style]}
    />
  );
}
