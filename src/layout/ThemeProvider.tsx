import React, {createContext, useContext, useMemo, useState} from 'react';
import {useColorScheme} from 'react-native';
import {
  buildTheme,
  resolveScheme,
  Theme,
  ThemePreference,
} from '~/constants/tokens';

interface ThemeContextValue {
  theme: Theme;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface Props {
  children: React.ReactNode;
  initialPreference?: ThemePreference;
}

export function ThemeProvider({
  children,
  initialPreference = 'system',
}: Props): React.JSX.Element {
  const system = useColorScheme();
  const [preference, setPreference] =
    useState<ThemePreference>(initialPreference);
  const value = useMemo(
    () => ({
      theme: buildTheme(resolveScheme(preference, system)),
      preference,
      setPreference,
    }),
    [preference, system],
  );
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return ctx;
}

export function useTheme(): Theme {
  return useThemeContext().theme;
}
