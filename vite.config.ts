/// <reference types="vitest/config" />
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  test: {
    // The chat server has its own Vitest setup (server/).
    include: ['src/**/*.test.{ts,tsx}', 'shared/**/*.test.ts'],
  },
  server: {
    // The chat server (server/), which runs on its own port in development.
    proxy: { '/api': 'http://localhost:8787' },
  },
})
