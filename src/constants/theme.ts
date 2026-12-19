/**
 * Design tokens. Coffee palette in light and dark; the app follows the system setting.
 * Screens read colors through `useTheme()`, never hardcoded hex values.
 */

export const Colors = {
  light: {
    text: '#2B1D14',
    textSecondary: '#6E5A4C',
    background: '#FBF7F2',
    surface: '#F3EAE0',
    surfaceHigh: '#E9DBCB',
    outline: '#D3C1AE',
    primary: '#6F4E37', // coffee
    onPrimary: '#FFFFFF',
    accent: '#C8A27A', // crema
    good: '#3E7C4F',
    warning: '#B5761C',
    danger: '#B3261E',
  },
  dark: {
    text: '#F3E9DF',
    textSecondary: '#BFAE9E',
    background: '#17110D',
    surface: '#221913',
    surfaceHigh: '#30241C',
    outline: '#4A3A2E',
    primary: '#D9B48F',
    onPrimary: '#2B1D14',
    accent: '#A7825C',
    good: '#7FBF8E',
    warning: '#E2A85A',
    danger: '#F2B8B5',
  },
} as const;

export type ThemeColors = { [K in keyof typeof Colors.light]: string };
export type ThemeColor = keyof ThemeColors;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 8,
  medium: 16,
  large: 28,
  full: 999,
} as const;

export const Type = {
  display: { fontSize: 44, lineHeight: 52, fontWeight: '600' },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '600' },
  subtitle: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const;

export type TypeVariant = keyof typeof Type;
