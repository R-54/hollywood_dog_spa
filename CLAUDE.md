# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

`hollywood_dog_spa` is a React + TypeScript + Vite single-page website for a client, a dog grooming salon, with a Node backend in `server/` for its AI chat assistant. Write it as production code. The site's text is in Spanish. Styling uses Tailwind CSS (see Styling below).

The page is built and uses a light, warm theme. `App.tsx` renders `Header`, then three sections in `<main>`, then `Footer`:

- **`welcome`**: the brand lockup image as the title (`BrandLockup`), a short tagline, the call-to-action buttons and `DogCarousel`, a manual photo carousel of recently groomed dogs. Visitors change photos with the arrows, the dots, a swipe or the keyboard. It doesn't advance on its own. Its photos are listed in `recentDogs.ts`.
- **`services`**: one `ServiceCard` per service in `services.ts`. Each card shows a photo, a description, and the service name in a gold band across the bottom. There are no prices.
- **`appointment`**: the booking form (day, time, dog's name, owner's name, phone). There is no booking backend: a valid submission opens WhatsApp with the details for the customer to send. Holidays show as closed days, named under the calendar.

After `Footer`, `App.tsx` renders **`chat`**: a floating button (bottom right), the dog's head, that opens a chat window for an AI assistant backed by Claude through `server/` (see Chat server below). `useChat.ts` streams each reply through `src/api/hooks/useChatStream.ts`. When the assistant prepares a booking, its message carries an "Enviar por WhatsApp" button with the prefilled link; errors show a message with a WhatsApp button. Its avatar is a poodle sprite, `src/assets/chat/poodle-sprite.webp`: one strip of 12 transparent 250 × 240 frames, all drawn peeking over the same ledge (87.9% down the frame), so in the window the dog sits on the top border with its paws over the edge. `useLauncherNudge` shows the launcher's speech bubble once, 8 s after the page loads, for 8 s, unless the chat was already opened. `poodleAnimations.ts` names the frames and defines the animations, and `usePoodleAnimation` plays them: a base animation loops, and `play()` plays another once over it. With reduced motion, each animation shows a single still frame.

Business details (name, contact, address, hours, social links) and the service names and descriptions live in `shared/business.ts` (`src/utils/constants.ts` re-exports `BUSINESS`). They are still placeholders, each marked with a `TODO`. The appointment times are in `shared/schedule.ts`: hourly start times every day, kept in step with `BUSINESS.hours`, worked out in the salon's time zone (`America/Mexico_City`). The days the salon closes are in `shared/holidays.ts`, the file the owner edits: yearly rules (official days off plus Holy Thursday, Good Friday, 2 Nov and 12 Dec), plus single closed or open dates. Shared code is in `src/components/` and `src/utils/`, the chat API client in `src/api/`, and the theme context (light/dark) in `src/stores/theme/`. The other folders under Architecture (`hooks`, `types`) are empty: create files there only when code needs them. There is no router, state library or data-fetching library, so ask before adding one.

### Chat server

`server/` is a Fastify app with its own `package.json`. In development Node runs its TypeScript directly; for production esbuild bundles it into `server/dist/index.mjs`. `POST /api/chat` takes `{ sessionToken?, message }` and streams server-sent events (`delta`, `handoff`, `session`, `done`, `error`); the contract is `shared/chatProtocol.ts`. The server stores no conversations: after each reply it seals the conversation into an encrypted token (`server/src/sessions/sessionTokens.ts`, AES-256-GCM with `SESSION_SECRET`) that the browser sends back with the next message, so any instance can answer. Don't add in-memory state that must survive between requests: in production the server runs as on-demand functions. It runs a streaming tool-use loop with Claude (`server/src/assistant/claudeAssistant.ts`, behind the `Assistant` interface in `assistant.ts`; model `claude-opus-5-5` at low effort by default) and gives it the tools in `server/src/assistant/tools/`, one folder per tool, registered in `toolset.ts`: `get_availability` (today's date at the salon, open days and times, holidays) and `prepare_appointment` (re-checks the slot and phone, then builds the WhatsApp link with `shared/whatsapp.ts`). The system prompt (`server/src/assistant/systemPrompt.ts`) is built from `shared/business.ts` and keeps the assistant to the spa's topics. Each reply has a deadline (`TURN_TIMEOUT_SECONDS`, 25 s) to stay under the hosting's request time limit. See `server/README.md` for setup, configuration and deployment.

### Deployment

The site and the server deploy together to AWS Amplify Gen 3 (`amplify.jsonc`): Amplify installs both packages, bundles the server, builds the site, and the Node.js adapter (`@aws-amplifygen3/adapter-nodejs`, a root dev dependency) packages them into `.amplify/`, routing `/api` to the server and everything else to `dist/`. The server's secrets (`ANTHROPIC_API_KEY`, `SESSION_SECRET`) and `TRUST_PROXY=4` are set per environment with `aws amplifygen3 var set`, never in files. Production deploys wait for the user's go-ahead.

### `shared/`

Plain TypeScript with no dependencies and no browser- or Node-only APIs, imported by both the website and `server/`: business data, calendar helpers, holidays, the schedule, the WhatsApp message and the chat protocol. Put code here only when both sides need it. In development Vite proxies `/api` to the server on port 8787; in production `VITE_CHAT_API_URL` points the site at it.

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
shared/                   # code used by both the website and server/ (see Project state)
server/src/               # the chat server: http/, chat/, assistant/ (with tools/), sessions/, lib/ (see server/README.md)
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

Website (repo root):

- `npm run dev`: start the Vite dev server with HMR
- `npm run build`: type-check (`tsc -b`) then build for production into `dist/`
- `npm run lint`: run ESLint over the repo, `server/` and `shared/` included
- `npm run preview`: serve the production build locally
- `npm test`: run the Vitest tests in `src/` and `shared/`

Chat server (run in `server/`, or from the root with `npm --prefix server <command>`):

- `npm install`: install the server's own dependencies (separate from the root's)
- `npm run dev`: start on http://localhost:8787 with file watching, reading `server/.env` if present (copy it from `.env.example`)
- `npm run build`: bundle the server into `server/dist/index.mjs`
- `npm start`: start the bundle, for production
- `npm test`: run the server's tests
- `npm run typecheck`: type-check the server and `shared/`

To use the chat locally, run the server and `npm run dev` at the root in two terminals; Vite proxies `/api` to port 8787. `GET /api/health` answers `{"status":"ok"}`. The server needs Claude credentials: `ant auth login` or `ANTHROPIC_API_KEY` in `server/.env` (never commit `.env`). Don't call the real API from tests or checks unless the user asks: it costs money.

Tests use Vitest and sit beside the file they test. Server tests mock Claude, so they make no API calls. After a change, run the checks for each side it touches: `npm run lint`, `npm run build` and `npm test` at the root, and `npm test` and `npm run typecheck` in `server/` for changes to `server/` or `shared/`.

## Toolchain notes

- **React 19 with the React Compiler** is enabled through `@rolldown/plugin-babel` and `reactCompilerPreset()` in `vite.config.ts`. Memoization is automatic, so don't add `useMemo`, `useCallback` or `React.memo` by hand unless profiling shows a need.
- **Vite 8 (Rolldown)** with Vite devtools enabled only for `serve`.
- **TypeScript 6** in bundler mode (`tsconfig.app.json`). `verbatimModuleSyntax` is on, so import types with `import type`. `erasableSyntaxOnly` is on, so don't use `enum`, `namespace` or constructor parameter properties. `noUnusedLocals` and `noUnusedParameters` will fail `npm run build`. Imports may include the `.tsx` extension (for example `import App from './App.tsx'`).
- **ESLint** uses a flat config with `typescript-eslint` recommended, `react-hooks` and `react-refresh` (Vite preset). Component files should export only components, so HMR keeps working.
- **Chat server toolchain:** in development Node 24+ runs `server/src/index.ts` directly with built-in type stripping; production runs the esbuild bundle (`npm run build` in `server/`), because the Amplify adapter needs a JavaScript entrypoint. Either way the server (and `shared/`) must stay erasable TypeScript: `import type`, no `enum`, `namespace` or parameter properties, and relative imports with the `.ts` extension. `server/tsconfig.json` is strict with `noUncheckedIndexedAccess`, and also checks `shared/`. The stack is Fastify 5 (with `@fastify/cors` and `@fastify/rate-limit`), the Anthropic TypeScript SDK and Zod 4, which validates the environment (`config.ts`), request bodies and tool inputs.
- Static assets go in `public/` (served from the root URL) or `src/assets/` (imported in code).
- **Brand logo:** `src/assets/logo-emblem.png` is the client's circular poodle emblem, in gold on a transparent background, rendered by `src/components/logo/Logo.tsx`. `public/favicon.png` is the same emblem at 64 px. The client's original files are gold on black. They were converted for the light theme: the black became transparent and the gold was deepened, with the shape left unchanged. The black-background originals are in the git history. The full lockup (emblem, "SHDS" monogram, name and tagline) is the welcome section's `h1`, rendered by `features/welcome/components/brand_lockup/BrandLockup.tsx`, which picks the file for the current theme with `useTheme()`: `src/assets/logo-lockup-light.webp` (from the client's gold-on-white version) and `logo-lockup-dark.webp` (from the gold-on-black one), each with a half-size `-sm` copy for `srcset`. Both had their background made transparent (color to alpha, so edges and the gold gradient are unchanged) and share one canvas size, 1164 × 697. Don't redraw the logo in SVG or CSS.
- **Photos** are 4:5 portrait WebP files: `src/assets/services/` (960 × 1200, one per service in `features/services/services.ts`) and `src/assets/recent_dogs/` (800 × 1000, listed in `features/welcome/recentDogs.ts`, shown in the welcome carousel).
