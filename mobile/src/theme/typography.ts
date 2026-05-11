import { Platform } from 'react-native';

/**
 * iOS: system. Android: Roboto. Weights picked to read well on both.
 * We keep one font family (system) for speed and consistency; bolder
 * weights handle hierarchy.
 */
const fontFamily = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'System',
});

export const typography = {
  fontFamily,

  display: { fontSize: 32, lineHeight: 38, fontWeight: '700' as const, letterSpacing: -0.5 },
  h1:      { fontSize: 26, lineHeight: 32, fontWeight: '700' as const, letterSpacing: -0.3 },
  h2:      { fontSize: 22, lineHeight: 28, fontWeight: '600' as const, letterSpacing: -0.2 },
  title:   { fontSize: 18, lineHeight: 24, fontWeight: '600' as const },
  body:    { fontSize: 16, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  small:   { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
  button:  { fontSize: 16, lineHeight: 20, fontWeight: '600' as const },
} as const;

export type TypographyVariant = keyof Omit<typeof typography, 'fontFamily'>;
