import { createContext, useContext, type ReactNode } from 'react';
import { theme, type Theme } from '../../theme/index.js';

/**
 * Theme is locked to the brand palette. The provider exists so every screen
 * reads colors/spacing/typography through a single channel — making a
 * future mode toggle or A/B a mechanical change rather than a refactor.
 */
const ThemeContext = createContext<Theme>(theme);

export function ThemeProvider({ children }: { children: ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): Theme {
  return useContext(ThemeContext);
}
