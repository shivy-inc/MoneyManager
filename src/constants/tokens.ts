// Colour tokens from design/project/Components.dc.html (final coral values).
// Token names kept as in the design (`teal` carries the coral accent).

export type ColorScheme = 'light' | 'dark';

export interface ColorTokens {
  teal: string;
  tealD: string;
  tealSoft: string;
  tealText: string;
  blue: string;
  blueSoft: string;
  violet: string;
  slate: string;
  amber: string;
  amberText: string;
  red: string;
  redSoft: string;
  redText: string;
  primary: string;
  onPrimary: string;
  danger: string;
  onDanger: string;
  bg: string;
  surface: string;
  surface2: string;
  ink: string;
  ink2: string;
  ink3: string;
  line: string;
  line2: string;
  toastBg: string;
  toastFg: string;
  toastAction: string;
  scrim: string;
  shadowColor: string;
  shadowOpacity: number;
  /** 8-digit hex alpha suffix for category tints. */
  tintAlpha: string;
}

export const lightColors: ColorTokens = {
  teal: '#EE6352',
  tealD: '#D04533',
  tealSoft: '#FDECEA',
  tealText: '#B83A2A',
  blue: '#3A72D4',
  blueSoft: '#E8EFFB',
  violet: '#7E6BD4',
  slate: '#7A7A82',
  amber: '#F2A73B',
  amberText: '#8F5A00',
  red: '#D6304F',
  redSoft: '#FBE7EC',
  redText: '#B0213F',
  primary: '#D04533',
  onPrimary: '#FFFFFF',
  danger: '#B0213F',
  onDanger: '#FFFFFF',
  bg: '#F4F4F5',
  surface: '#FFFFFF',
  surface2: '#FAFAFA',
  ink: '#1C1C1E',
  ink2: '#66666B',
  ink3: '#A1A1A6',
  line: '#E5E5E8',
  line2: '#F0F0F2',
  toastBg: '#1C1C1E',
  toastFg: '#F4F4F5',
  toastAction: '#F27A6C',
  scrim: 'rgba(28,28,30,0.42)',
  shadowColor: '#1C1C1E',
  shadowOpacity: 0.07,
  tintAlpha: '1F',
};

export const darkColors: ColorTokens = {
  teal: '#F27A6C',
  tealD: '#D9584A',
  tealSoft: '#3A2421',
  tealText: '#F27A6C',
  blue: '#5C8CE8',
  blueSoft: '#182740',
  violet: '#9C8BE6',
  slate: '#8E8E96',
  amber: '#F5B559',
  amberText: '#F5B559',
  red: '#FF6F8A',
  redSoft: '#3D1C25',
  redText: '#FF6F8A',
  primary: '#F27A6C',
  onPrimary: '#2A0E09',
  danger: '#FF6F8A',
  onDanger: '#2A0E09',
  bg: '#121214',
  surface: '#1E1E20',
  surface2: '#262629',
  ink: '#F2F2F4',
  ink2: '#A5A5AB',
  ink3: '#74747A',
  line: '#333337',
  line2: '#2A2A2D',
  toastBg: '#F2F2F4',
  toastFg: '#1C1C1E',
  toastAction: '#9E3022',
  scrim: 'rgba(0,0,0,0.6)',
  shadowColor: '#000000',
  shadowOpacity: 0.35,
  tintAlpha: '2E',
};

export const palettes: Record<ColorScheme, ColorTokens> = {
  light: lightColors,
  dark: darkColors,
};

/** Category/icon tile tint: colour + alpha suffix (1F light, 2E dark). */
export function tint(color: string, scheme: ColorScheme): string {
  return color.slice(0, 7) + palettes[scheme].tintAlpha;
}

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  md: 10,
  card: 14,
  sheet: 20,
  pill: 999,
} as const;

export const layout = {
  minTouch: 44,
  statusBar: 59,
  tabBar: 49,
  homeIndicator: 34,
} as const;

/** System font (San Francisco on iOS); only the weight varies. */
export const fonts = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

const tabular = ['tabular-nums'] as const;

export const typography = {
  display: {fontWeight: fonts.bold, fontSize: 28, lineHeight: 34},
  title: {fontWeight: fonts.semibold, fontSize: 24, lineHeight: 30},
  headline: {fontWeight: fonts.semibold, fontSize: 20, lineHeight: 26},
  body: {fontWeight: fonts.regular, fontSize: 16, lineHeight: 22},
  bodyStrong: {fontWeight: fonts.medium, fontSize: 16, lineHeight: 22},
  callout: {fontWeight: fonts.regular, fontSize: 15, lineHeight: 20},
  subhead: {fontWeight: fonts.regular, fontSize: 14, lineHeight: 19},
  footnote: {fontWeight: fonts.regular, fontSize: 13, lineHeight: 18},
  caption: {fontWeight: fonts.medium, fontSize: 12, lineHeight: 16},
  micro: {fontWeight: fonts.medium, fontSize: 11, lineHeight: 14},
  amount: {
    fontWeight: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    fontVariant: tabular,
  },
} as const;

export interface Theme {
  scheme: ColorScheme;
  colors: ColorTokens;
  spacing: typeof spacing;
  radii: typeof radii;
  layout: typeof layout;
  fonts: typeof fonts;
  typography: typeof typography;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export function resolveScheme(
  preference: ThemePreference,
  system: string | null | undefined,
): ColorScheme {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return system === 'dark' ? 'dark' : 'light';
}

export function buildTheme(scheme: ColorScheme): Theme {
  return {
    scheme,
    colors: palettes[scheme],
    spacing,
    radii,
    layout,
    fonts,
    typography,
  };
}
