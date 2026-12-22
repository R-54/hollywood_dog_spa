import { use } from 'react';
import { ThemeContext } from './themeContext.ts';

/** The current theme and the functions that change it. Must be used inside `ThemeProvider`. */
export function useTheme() {
  const context = use(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
