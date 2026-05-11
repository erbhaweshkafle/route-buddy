import { theme, type Theme } from '../theme/index.js';

/**
 * Returns the single theme. Kept as a hook so we can later add mode
 * switching (we won't — brand is light-only — but the abstraction stays
 * cheap and screens already depend on it).
 */
export function useTheme(): Theme {
  return theme;
}
