import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import * as RN from 'react-native';
import {
  buildTheme,
  darkColors,
  lightColors,
  resolveScheme,
  tint,
} from '~/constants/tokens';
import {ThemeProvider, useThemeContext} from '~/layout/ThemeProvider';

describe('tokens', () => {
  it('light and dark palettes share the same keys', () => {
    expect(Object.keys(darkColors).sort()).toEqual(
      Object.keys(lightColors).sort(),
    );
  });
  it('uses final coral values', () => {
    expect(lightColors.teal).toBe('#EE6352');
    expect(lightColors.primary).toBe('#D04533');
    expect(darkColors.onPrimary).toBe('#2A0E09');
  });
  it('tints with mode alpha', () => {
    expect(tint('#3A72D4', 'light')).toBe('#3A72D41F');
    expect(tint('#3A72D4', 'dark')).toBe('#3A72D42E');
  });
  it('resolves scheme', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
    expect(buildTheme('dark').colors).toBe(darkColors);
  });
});

describe('ThemeProvider', () => {
  it('follows system then preference', () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
    let ctx!: ReturnType<typeof useThemeContext>;
    const Probe = () => {
      ctx = useThemeContext();
      return null;
    };
    ReactTestRenderer.act(() => {
      ReactTestRenderer.create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });
    expect(ctx.theme.scheme).toBe('dark');
    ReactTestRenderer.act(() => ctx.setPreference('light'));
    expect(ctx.theme.scheme).toBe('light');
    expect(ctx.theme.colors.bg).toBe('#F4F4F5');
  });
});
