# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

`hollywood_dog_spa` is a React + TypeScript + Vite single-page website being built for a client. Write it as production code. It's at the starting point: `src/App.tsx` renders a placeholder, and none of the folders described under Architecture exist yet. Create them as code needs them. There is no router, state library, data-fetching library, styling framework or test setup, so ask before adding one.

## Architecture

The app is a single-page web app built from "sections". Each section is one feature, and `App.tsx` puts the sections together to form the page.

```
src/
├── features/
│   └── <feature_name>/
│       ├── components/   # components used only by this feature
│       ├── hooks/        # hooks used only by this feature
│       └── <FeatureName>.tsx   # the section's entry component, rendered by App.tsx
├── components/           # components shared by two or more features
├── hooks/                # shared hooks that aren't API calls
├── api/                  # API request functions and their request/response types
│   └── hooks/            # hooks that wrap API calls (the usual way features fetch data)
├── stores/               # state stores, only when shared state is actually needed
├── types/                # types shared by two or more features that aren't API types
└── utils/                # constants and utility functions
```

### Where code goes

- **Code belongs to its feature first.** Put a component or hook in `features/<feature_name>/components` or `features/<feature_name>/hooks` when only that feature uses it. Deleting a feature's folder should then remove all of its code and leave no dead code behind.
- **Move code into a shared folder only when a second feature needs it.** At that point, move it to `src/components/` or `src/hooks/`.
- **API calls go through hooks where possible.** Write request functions in `src/api/` and wrap them in hooks in `src/api/hooks/`. Components use those hooks, not `fetch` or the request functions directly. Use a plain function only where a hook can't work, such as outside React.
- **Features don't import from other features.** Anything two features share goes in a shared folder.

### Types and tests

Types and tests live next to the code that uses them, the same way components and hooks do.

- **Props types stay in the component file** (`type Props = {...}`). Create a `types.ts` inside a feature only when several files in that feature use its types.
- **API types live in `src/api/`**, next to the request functions that use them (for example, `src/api/services.ts` exports `fetchServices` and `Service`). Features import API types from there, not from `src/types/`.
- **`src/types/` holds only shared types** that two or more features use and that aren't API types. Keep it small: a type used by only one feature belongs in that feature.
- **Work types out from code when possible** (`ReturnType`, `typeof`, or `z.infer` if a schema library is added) rather than writing the same type twice by hand.
- **Tests sit beside the file they test** as `*.test.ts` or `*.test.tsx` (for example, `BookingForm.tsx` and `BookingForm.test.tsx`), so a deleted feature takes its tests with it.

## Commands

- `npm run dev`: start the Vite dev server with HMR
- `npm run build`: type-check (`tsc -b`) then build for production into `dist/`
- `npm run lint`: run ESLint over the repo
- `npm run preview`: serve the production build locally

No test runner is configured. If tests are needed, add Vitest, since it fits the existing Vite setup.

## Toolchain notes

- **React 19 with the React Compiler** is enabled through `@rolldown/plugin-babel` and `reactCompilerPreset()` in `vite.config.ts`. Memoization is automatic, so don't add `useMemo`, `useCallback` or `React.memo` by hand unless profiling shows a need.
- **Vite 8 (Rolldown)** with Vite devtools enabled only for `serve`.
- **TypeScript 6** in bundler mode (`tsconfig.app.json`). `verbatimModuleSyntax` is on, so import types with `import type`. `erasableSyntaxOnly` is on, so don't use `enum`, `namespace` or constructor parameter properties. `noUnusedLocals` and `noUnusedParameters` will fail `npm run build`. Imports may include the `.tsx` extension (for example `import App from './App.tsx'`).
- **ESLint** uses a flat config with `typescript-eslint` recommended, `react-hooks` and `react-refresh` (Vite preset). Component files should export only components, so HMR keeps working.
- Static assets go in `public/` (served from the root URL) or `src/assets/` (imported in code). `src/assets/hero.png` is available for use.
