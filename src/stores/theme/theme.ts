/** Plain theme values, without React, so the server-rendered layout can import them too. */

export type Theme = 'light' | 'dark';

/** localStorage key for the visitor's choice. The inline script in app/layout.tsx reads it too. */
export const THEME_STORAGE_KEY = 'theme';
