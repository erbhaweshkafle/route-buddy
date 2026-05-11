import { colors } from './colors.js';
import { radius } from './radius.js';
import { shadows } from './shadows.js';
import { spacing } from './spacing.js';
import { typography } from './typography.js';

export const theme = {
  colors,
  spacing,
  radius,
  shadows,
  typography,
} as const;

export type Theme = typeof theme;

export { colors, spacing, radius, shadows, typography };
