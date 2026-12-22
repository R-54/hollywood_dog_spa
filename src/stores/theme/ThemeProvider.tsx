'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { THEME_STORAGE_KEY, type Theme } from './theme.ts';
import { ThemeContext } from './themeContext.ts';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function readStoredTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    // Storage can be blocked (private mode, strict privacy settings).
    return null;
  }
}

/** The theme on <html data-theme>, which the inline script in layout.tsx sets before the first paint. */
function readAppliedTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

/** Re-renders when data-theme changes, and follows the OS setting until the visitor picks a theme. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const query = window.matchMedia(DARK_QUERY);
  const handleSystemChange = (event: MediaQueryListEvent) => {
    if (!readStoredTheme()) applyTheme(event.matches ? 'dark' : 'light');
  };
  query.addEventListener('change', handleSystemChange);

  return () => {
    observer.disconnect();
    query.removeEventListener('change', handleSystemChange);
  };
}

type Props = {
  children: ReactNode;
};

/**
 * Holds the site's color theme. Until the visitor picks one, it follows the OS setting.
 * The theme lives in `data-theme` on <html>, which swaps the color tokens in index.css. The server
 * doesn't know it, so it renders the light theme and the client switches right after hydration;
 * CSS has already applied the real theme by then, so nothing flashes.
 */
export default function ThemeProvider({ children }: Props) {
  const theme = useSyncExternalStore<Theme>(subscribe, readAppliedTheme, () => 'light');

  useEffect(() => {
    // Match the browser UI (mobile address bar) to the page background.
    const background = getComputedStyle(document.documentElement).getPropertyValue('--color-cream').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
  }, [theme]);

  const setTheme = (next: Theme) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // The choice still applies for this visit.
    }
    applyTheme(next);
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  return <ThemeContext value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext>;
}
