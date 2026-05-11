/**
 * Palette is LOCKED per the product brief.
 * Any color used in the app must come from this file.
 */
export const colors = {
  // Surfaces
  background: '#F7F7F8',
  card: '#FFFFFF',
  border: '#E5E7EB',
  borderStrong: '#D1D5DB',

  // Text
  text: '#111111',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  textInverse: '#FFFFFF',

  // Brand / semantic
  accent: '#FF6B00',
  accentPressed: '#E55F00',
  accentSoft: '#FFF1E5',

  success: '#22C55E',
  successSoft: '#DCFCE7',

  error: '#EF4444',
  errorSoft: '#FEE2E2',

  warning: '#F59E0B',
  warningSoft: '#FEF3C7',

  // Utility
  overlay: 'rgba(17, 17, 17, 0.45)',
  skeleton: '#EDEEF0',
  skeletonShimmer: '#F5F6F8',
} as const;

export type AppColor = keyof typeof colors;
