import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import ThemeProvider from '@/stores/theme/ThemeProvider.tsx';
import { THEME_STORAGE_KEY } from '@/stores/theme/theme.ts';
import '@/index.css';

export const metadata: Metadata = {
  title: 'Salón Hollywood Dog Spa',
  description: 'Salón Hollywood Dog Spa: grooming, baños y cortes para tu perrito. Agenda tu cita en línea.',
  icons: { icon: { url: '/favicon.png', type: 'image/png' } },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // The light page background. ThemeProvider updates it when the theme changes.
  themeColor: '#faf6ee',
};

// Applies the theme before the first paint so dark mode doesn't flash light. Same key and rules as
// ThemeProvider.tsx, which reads the result from <html data-theme>.
const applyThemeScript = `(function () {
  var theme;
  try { theme = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}); } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
})();`;

type Props = {
  children: ReactNode;
};

export default function RootLayout({ children }: Props) {
  return (
    // The inline script sets data-theme before React hydrates, so <html> differs from the server's.
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyThemeScript }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
