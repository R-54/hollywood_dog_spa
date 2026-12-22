import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
  },
  resolve: {
    alias: {
      // The `@/` import alias from tsconfig.json.
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // `server-only` throws outside a React Server Components build: tests import server code directly.
      'server-only': fileURLToPath(new URL('./src/test/serverOnlyStub.ts', import.meta.url)),
    },
  },
});
