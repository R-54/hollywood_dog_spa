# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

`hollywood_dog_spa` is a React + TypeScript + Vite single-page website for a client, a dog grooming salon. Write it as production code. The site's text is in Spanish. Styling uses Tailwind CSS (see Styling below).

The page is built and uses a light, warm theme. `App.tsx` renders `Header`, then three sections in `<main>`, then `Footer`:

- **`welcome`**: the brand lockup image as the title (`BrandLockup`), a short tagline, the call-to-action buttons and `DogCarousel`, a manual photo carousel of recently groomed dogs. Visitors change photos with the arrows, the dots, a swipe or the keyboard. It doesn't advance on its own. Its photos are listed in `recentDogs.ts`.
- **`services`**: one `ServiceCard` per service in `services.ts`. Each card shows a photo, a description, and the service name in a gold band across the bottom. There are no prices.
- **`appointment`**: the booking form (day, time, dog's name, owner's name, phone). There is no backend: a valid submission opens WhatsApp with the details for the customer to send.

After `Footer`, `App.tsx` renders **`chat`**: a floating button (bottom right), the dog's head, that opens a chat window for an AI assistant. It's UI only for now: `useChat.ts` answers every message with a placeholder reply (marked `TODO`) until a backend connects it to Claude. Its avatar is a poodle sprite, `src/assets/chat/poodle-sprite.webp`: one strip of 12 transparent 250 × 240 frames, all drawn peeking over the same ledge (87.9% down the frame), so in the window the dog sits on the top border with its paws over the edge. `useLauncherNudge` shows the launcher's speech bubble once, 8 s after the page loads, for 8 s, unless the chat was already opened. `poodleAnimations.ts` names the frames and defines the animations, and `usePoodleAnimation` plays them: a base animation loops, and `play()` plays another once over it. With reduced motion, each animation shows a single still frame.

Business details (name, contact, address, hours, social links) live in `src/utils/constants.ts`. These and the service descriptions are still placeholders, each marked with a `TODO`. The appointment times are in `schedule.ts`: hourly start times every day, kept in step with `BUSINESS.hours`. Shared code is in `src/components/` and `src/utils/`, and the theme context (light/dark) is in `src/stores/theme/`. The other folders under Architecture (`api`, `hooks`, `types`) are empty: create files there only when code needs them. There is no router, state library, data-fetching library or test setup, so ask before adding one.

## Architecture

The app is a single-page web app built from "sections". Each section is one feature, and `App.tsx` puts the sections together to form the page.

```
src/
├── features/
│   └── <feature_name>/
│       ├── components/   # components used only by this feature
│       │   └── <component_name>/
│       │       └── <ComponentName>.tsx
│       ├── hooks/        # hooks used only by this feature
│       └── <FeatureName>.tsx   # the section's entry component, rendered by App.tsx
├── components/           # components shared by two or more features
│   └── <component_name>/
│       └── <ComponentName>.tsx
├── hooks/                # shared hooks that aren't API calls
├── api/                  # API request functions and their request/response types
│   └── hooks/            # hooks that wrap API calls (the usual way features fetch data)
├── stores/               # state stores, only when shared state is actually needed
├── types/                # types shared by two or more features that aren't API types
└── utils/                # constants and utility functions
```

### Where code goes

- **Code belongs to its feature first.** Put a component or hook in `features/<feature_name>/components` or `features/<feature_name>/hooks` when only that feature uses it. Deleting a feature's folder should then remove all of its code and leave no dead code behind.
- **Every component lives in its own folder.** This applies to shared components in `src/components/` and to feature components in `features/<feature_name>/components/`:
  - Name the folder after the component in snake_case, and the file in PascalCase: `components/button/Button.tsx`, `components/button_link/ButtonLink.tsx`, `features/welcome/components/gold_waves/GoldWaves.tsx`.
  - Put only that component's files in its folder: the component, its test (`ButtonLink.test.tsx`) and anything only it uses.
  - Import the component file directly (`import Logo from '../../components/logo/Logo.tsx'`). Don't add `index.ts` barrel files.
  - A feature's entry component (`<FeatureName>.tsx`) is the one exception: it stays at the root of its feature folder.
- **Move code into a shared folder only when a second feature needs it.** At that point, move it to `src/components/` or `src/hooks/`. Move a component's whole folder, not just its file.
- **API calls go through hooks where possible.** Write request functions in `src/api/` and wrap them in hooks in `src/api/hooks/`. Components use those hooks, not `fetch` or the request functions directly. Use a plain function only where a hook can't work, such as outside React.
- **Features don't import from other features.** Anything two features share goes in a shared folder.

### Types and tests

Types and tests live next to the code that uses them, the same way components and hooks do.

- **Props types stay in the component file** (`type Props = {...}`). Create a `types.ts` inside a feature only when several files in that feature use its types.
- **API types live in `src/api/`**, next to the request functions that use them (for example, `src/api/services.ts` exports `fetchServices` and `Service`). Features import API types from there, not from `src/types/`.
- **`src/types/` holds only shared types** that two or more features use and that aren't API types. Keep it small: a type used by only one feature belongs in that feature.
- **Work types out from code when possible** (`ReturnType`, `typeof`, or `z.infer` if a schema library is added) rather than writing the same type twice by hand.
- **Tests sit beside the file they test** as `*.test.ts` or `*.test.tsx` (for example, `BookingForm.tsx` and `BookingForm.test.tsx`), so a deleted feature takes its tests with it.

## Styling

All styling uses **Tailwind CSS v4**, loaded through `@tailwindcss/vite` in `vite.config.ts`. There is no `tailwind.config.js`: the theme is set in CSS.

- **Style with utility classes in `className`.** Don't add per-component `.css` files, CSS modules or inline `style` objects. Use inline `style` only for values computed at runtime, such as an animation delay that depends on an index.
- **`src/index.css` is the only stylesheet.** It holds `@import 'tailwindcss'`, the `@theme` tokens, custom `@utility` classes and a small `@layer base`. Add new design tokens there, not as hard-coded values in components.
- **Use the theme tokens.** The site uses a light, warm palette. Colors: `cream` (page background), `surface` (cards, inputs, menus), `line` (borders), `ink` (text), `muted` (secondary text), `gold` (accents such as rings and borders), `gold-soft` (gold-tinted backgrounds), `gold-deep` (gold text, and filled controls, which plain `gold` is too light for), `on-gold` (text on `gold-deep` fills; use it instead of `text-white`) and `danger`. Fonts: `font-display` (headlines and brand names) and `font-sans` (all other text) are both IBM Plex Sans Condensed, self-hosted as WOFF2 in `src/assets/fonts/ibm_plex_sans_condensed/` with its license and declared with `@font-face` in `index.css`. Text is regular weight, with `font-semibold` or `font-bold` for emphasis; `font-thin` is reserved for the brand name in the sticky header. Only weights 100, 400, 600 and 700 are shipped, with no italics: add the file and `@font-face` rule before using another weight. There are no external font requests. Shadows: `shadow-card` and `shadow-card-hover`. Utilities: `container-page` and `bg-gold-gradient`. Use the `--header-height` variable for the sticky header.
- **Use arbitrary values (`text-[clamp(...)]`) only for one-offs.** If a value repeats, make it a theme token or an `@utility`.
- **Reuse styled elements through components, not `@apply`.** For example, `src/components/button_link/ButtonLink.tsx` provides the shared button styles. Inside one file, a class string used several times can be a `const` near the top of the file.
- **Light and dark themes** swap token values only. `ThemeProvider` (`src/stores/theme/`) sets `data-theme` on `<html>`, and `index.css` redefines the color and shadow tokens under `[data-theme='dark']`; an inline script in `index.html` applies the saved theme before first paint. Use the tokens and both themes work: don't add `dark:` variants or hard-coded colors. Read or change the theme with `useTheme()`.
- **Keep the design mobile first:** write unprefixed classes for small screens and add `sm:`, `md:`, `lg:` for larger ones. Add `motion-reduce:` variants to animations.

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
- Static assets go in `public/` (served from the root URL) or `src/assets/` (imported in code).
- **Brand logo:** `src/assets/logo-emblem.png` is the client's circular poodle emblem, in gold on a transparent background, rendered by `src/components/logo/Logo.tsx`. `public/favicon.png` is the same emblem at 64 px. The client's original files are gold on black. They were converted for the light theme: the black became transparent and the gold was deepened, with the shape left unchanged. The black-background originals are in the git history. The full lockup (emblem, "SHDS" monogram, name and tagline) is the welcome section's `h1`, rendered by `features/welcome/components/brand_lockup/BrandLockup.tsx`, which picks the file for the current theme with `useTheme()`: `src/assets/logo-lockup-light.webp` (from the client's gold-on-white version) and `logo-lockup-dark.webp` (from the gold-on-black one), each with a half-size `-sm` copy for `srcset`. Both had their background made transparent (color to alpha, so edges and the gold gradient are unchanged) and share one canvas size, 1164 × 697. Don't redraw the logo in SVG or CSS.
- **Photos** are 4:5 portrait WebP files: `src/assets/services/` (960 × 1200, one per service in `features/services/services.ts`) and `src/assets/recent_dogs/` (800 × 1000, listed in `features/welcome/recentDogs.ts`, shown in the welcome carousel).
