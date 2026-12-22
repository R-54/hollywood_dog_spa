import { readdirSync } from 'node:fs';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import { defineConfig, globalIgnores } from 'eslint/config';

/** Bans imports matching `regex`, with `message` explaining the layer rule. */
const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: patterns.map(([regex, message]) => ({ regex, message })) }],
});

const features = readdirSync(new URL('./src/features', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

export default defineConfig([
  globalIgnores(['.next', '.amplify', 'dist', 'next-env.d.ts']),
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // The photos are already sized WebP files with width, height and srcset where it matters:
      // plain <img> elements, not next/image.
      '@next/next/no-img-element': 'off',
    },
  },

  // Layer boundaries (see "Architecture" in CLAUDE.md).
  {
    // Pure business rules: no framework, no I/O, nothing from the layers that use them.
    files: ['src/domain/**'],
    rules: restrict(
      ['^@/(?!domain/)', 'src/domain/ is plain TypeScript: it may import only from src/domain/.'],
      ['^(react|next)(/|$)', 'src/domain/ is framework-free: no React or Next.js.'],
    ),
  },
  {
    // The browser–server contract and the browser's client for it.
    files: ['src/api/**'],
    rules: restrict(['^@/(?!(api|domain|utils)/)', 'src/api/ may import only from src/api/, src/domain/ and src/utils/.']),
  },
  {
    files: ['src/server/**'],
    rules: restrict(['^@/(?!(server|api|domain)/)', 'src/server/ may import only from src/server/, src/api/ (the contract) and src/domain/.']),
  },
  {
    // Shared UI code. (ESLint applies the last matching block's rule, so each block lists all its bans.)
    files: ['src/components/**', 'src/hooks/**', 'src/utils/**', 'src/stores/**'],
    rules: restrict(
      ['^@/features/', 'Shared code must not depend on a feature: move what both need into a shared folder.'],
      ['^@/server/', 'UI code must not import server code: call it through a route in src/app/api/.'],
    ),
  },
  // A feature may import its own files and shared folders, never another feature.
  ...features.map((feature) => ({
    files: [`src/features/${feature}/**`],
    rules: restrict(
      [`^@/features/(?!${feature}/)`, 'Features don’t import from other features: move shared code to a shared folder.'],
      ['^@/server/', 'UI code must not import server code: call it through a route in src/app/api/.'],
    ),
  })),
]);
