# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

`hollywood_dog_spa` is a Next.js (App Router) + React + TypeScript single-page website for a client, a dog grooming salon, with an AI chat assistant: a route handler in `src/app/api/chat/` backed by server-only code in `src/server/`, and an appointments API that records booking requests in the Amplify backend's Postgres. Write it as production code. The site's text is in Spanish. Styling uses Tailwind CSS (see Styling below).

The page is built and uses a light, warm theme. `src/app/layout.tsx` holds `<html>`, the metadata, the theme script and `ThemeProvider`; `src/app/page.tsx` renders `Header`, then three sections in `<main>`, then `Footer`:

- **`welcome`**: the brand lockup image as the title (`BrandLockup`), a short tagline, the call-to-action buttons and `DogCarousel`, a manual photo carousel of recently groomed dogs. Visitors change photos with the arrows, the dots, a swipe or the keyboard. It doesn't advance on its own. Its photos are listed in `recentDogs.ts`.
- **`services`**: one `ServiceCard` per service in `services.ts`. Each card shows a photo, a description, and the service name in a gold band across the bottom. There are no prices.
- **`appointment`**: the booking form (day, time, dog's name, owner's name, phone). A valid submission opens WhatsApp with the details for the customer to send, and records the request (see Appointments API below); the confirmation's "Abrir WhatsApp" link records it again under the same key. Holidays show as closed days, named under the calendar.

After `Footer`, `page.tsx` renders **`chat`**: a floating button (bottom right), the dog's head, that opens a chat window for an AI assistant backed by Claude through `POST /api/chat` (see Chat API below). `useChat.ts` streams each reply through `src/api/hooks/useChatStream.ts`. When the assistant prepares a booking, its message carries an "Enviar por WhatsApp" button with the prefilled link, and clicking it records the request; errors show a message with a WhatsApp button. Its avatar is a poodle sprite, `src/assets/chat/poodle-sprite.webp`: one strip of 12 transparent 250 × 240 frames, all drawn peeking over the same ledge (87.9% down the frame), so in the window the dog sits on the top border with its paws over the edge. `useLauncherNudge` shows the launcher's speech bubble once, 8 s after the page loads, for 8 s, unless the chat was already opened. `poodleAnimations.ts` names the frames and defines the animations, and `usePoodleAnimation` plays them: a base animation loops, and `play()` plays another once over it. With reduced motion, each animation shows a single still frame.

Business details (name, contact, address, hours, social links) and the service names and descriptions live in `src/domain/business.ts`. They are still placeholders, each marked with a `TODO`. The appointment times are in `src/domain/schedule.ts`: hourly start times every day, kept in step with `BUSINESS.hours`, worked out in the salon's time zone (`America/Mexico_City`). The days the salon closes are in `src/domain/holidays.ts`, the file the owner edits: yearly rules (official days off plus Holy Thursday, Good Friday, 2 Nov and 12 Dec), plus single closed or open dates. `src/domain/booking.ts` (`findBookableSlot`) decides whether a date and time can be booked, for the chat's tools and the appointments API. The other folders under Architecture (`hooks`, `types`) are empty: create files there only when code needs them. The App Router serves this one page and the API routes; there is no state library or data-fetching library, so ask before adding one.

### Chat API

`POST /api/chat` takes `{ history?, message }` and streams server-sent events (`delta`, `handoff`, `done`, `error`); the contract is `src/api/chatProtocol.ts`. The work is split by layer:

- `src/app/api/chat/route.ts`, HTTP only: the rate limit (`src/server/http/rateLimit.ts`: 20 a minute per visitor IP, found from `x-forwarded-for` with `TRUST_PROXY_HOPS`), body validation with Zod, and the SSE response (`src/server/http/eventStream.ts`, with a 15 s heartbeat).
- `src/server/chat/chatTurn.ts`: one visitor message. Turns the history into Claude messages, applies the 25 s deadline (under the hosting's 60 s limit), and maps the outcome to events, with Spanish messages for refusals and failures.
- `src/server/chat/assistant.ts`: the Anthropic SDK's tool runner (`client.beta.messages.toolRunner`, streaming, `thread: false`, at most 6 requests).
- `src/server/chat/tools.ts`: the tools, defined with `betaZodTool` and returned from `createTools()`. `get_availability` gives today's date at the salon, open days and times, and holidays. `prepare_appointment` re-checks the slot and phone, then builds the WhatsApp link with `src/domain/whatsapp.ts`; the handoff also carries the booking's values (`request`) for the appointments API. A tool throws an `Error` for input the model should fix; the runner sends the message back to the model.
- `src/server/chat/systemPrompt.ts`: built from `src/domain/business.ts`, it keeps the assistant to the spa's topics.
- `src/server/env.ts`: the validated settings, `CLAUDE_MODEL` (default `claude-haiku-5-5`), `CLAUDE_EFFORT` (default `low`) and `TRUST_PROXY_HOPS`. Read settings from `env`, never from `process.env` directly.
- `src/server/log.ts`: JSON-line logging. Log usage and status, never what visitors write.

### Appointments API

`POST /api/appointments` records a booking request when the visitor opens WhatsApp with it; the contract is `src/api/appointmentsProtocol.ts`. Every request carries an `Idempotency-Key` header (a UUID): the page makes one per booking with `crypto.randomUUID()` and sends it with every try of that booking.

- `src/app/api/appointments/route.ts`: rate limit (10 a minute), key and body validation with Zod, and the status for each outcome: 201 `created`, 200 `replayed` (key seen, same request) or `duplicate` (same booking under another key), 422 `idempotency_key_reused` or `invalid_slot`, 503 `unavailable`.
- `src/server/appointments/appointmentRequests.ts`: the idempotency logic. A known key is answered from its row without checking the schedule again; a new one is checked with `findBookableSlot`, then inserted. It hashes the request to spot a key reused for something else.
- `src/server/appointments/appointmentStore.ts`: the SQL, behind the `AppointmentStore` type, which tests replace with an in-memory fake. `insert … on conflict do nothing` makes the insert atomic, so of two tries with one key exactly one adds a row.
- `src/server/db/pool.ts`: the `pg` pool, from `@aws-amplifygen3/db-js`, which finds the database from the variables Amplify sets (deployed: the branch and its relay, signing in with the app's AWS role; `aws amplifygen3 local run`: the local stack). No connection string or password is configured anywhere. It connects as the table owner, which row level security doesn't filter.
- `src/api/appointments.ts` sends a request with `keepalive`, retrying network errors, 429 and 5xx twice with the same key; `src/api/hooks/useAppointmentRecorder.ts` skips keys already sent and lets a failed one be sent again on the next click. Recording never blocks WhatsApp or shows the visitor an error: WhatsApp is how the booking reaches the salon.

The schema is the SQL in `migrations/` (`<timestamp>_<name>.sql`, made with `aws amplifygen3 local migration create --description "..."`). Never edit a migration once applied: write a new one. `appointment_requests` has RLS on and no grant to `anon` or `authenticated`, so only server code reaches it; keep it that way for any table holding visitors' details. Log row ids and outcomes, never names or phones.

### Chat history

The server stores no conversations: `useChatStream.ts` keeps the completed exchanges and sends the last 20 messages as plain text with each new one, and the route validates them, so any instance can answer. Don't add in-memory state that must survive between requests: in production the routes run as on-demand functions. The rate limiter's per-instance memory is the one deliberate exception. Every module in `src/server/` starts with `import 'server-only'`. `GET /api/health` answers `{"status":"ok"}`.

### Deployment

The app deploys to AWS Amplify Gen 3 (`amplify.jsonc`, whose `backend` block gives it the managed Postgres): Amplify runs `npm ci`, then the Next.js adapter (`npx @aws-amplifygen3/adapter-nextjs`), which runs `next build` and packages the result into `.amplify/`: static files on the CDN, the API routes as on-demand functions. Keep the `build` script as plain `next build`. Each `deploy` applies new `migrations/` files to that environment's database (a branch per git branch outside production); it applies destructive SQL without asking, so check any `drop` or type change with the user first. `aws amplifygen3 local backend add` and `local init` rewrite `amplify.jsonc` and drop its comments: put them back. `.secrets/` and `amplify.local.json` are local and gitignored. The secret (`ANTHROPIC_API_KEY`) and `TRUST_PROXY_HOPS=4` are set per environment with `aws amplifygen3 var set`, never in files. Production deploys wait for the user's go-ahead.

## Architecture

The app is a single-page web app built from "sections". Each section is one feature, and `src/app/page.tsx` puts the sections together to form the page. The code is in layers, and each layer may import only from the layers below it:

```
src/
├── app/                  # routing only: layout.tsx, page.tsx, api/<name>/route.ts (thin HTTP adapters)
├── features/             # UI, one folder per section
│   └── <feature_name>/
│       ├── components/   # components used only by this feature
│       │   └── <component_name>/
│       │       └── <ComponentName>.tsx
│       ├── hooks/        # hooks used only by this feature
│       └── <FeatureName>.tsx   # the section's entry component, rendered by app/page.tsx
├── components/           # components shared by two or more features
│   └── <component_name>/
│       └── <ComponentName>.tsx
├── hooks/                # shared hooks that aren't API calls
├── stores/               # state stores, only when shared state is actually needed
├── types/                # types shared by two or more features that aren't API types
├── utils/                # UI constants and utility functions
├── api/                  # the browser–server contract (chatProtocol.ts) and the browser's request functions
│   └── hooks/            # hooks that wrap API calls (the usual way features fetch data)
├── server/               # server-only code, reached only through app/api routes
│   ├── appointments/     # recording booking requests: idempotency logic, the SQL
│   ├── chat/             # the chat assistant: turn, tool runner, tools, system prompt
│   ├── db/               # the Postgres pool (db-js)
│   ├── http/             # HTTP helpers: rate limit, server-sent events
│   ├── env.ts            # validated settings
│   └── log.ts
├── domain/               # the salon's business rules: business data, calendar, holidays, schedule, WhatsApp
└── test/                 # test-only setup (the `server-only` stub)
```

| Layer | May import from |
| --- | --- |
| `app/` | everything below |
| `features/` | its own folder, `components/`, `hooks/`, `stores/`, `types/`, `utils/`, `api/`, `domain/` |
| `components/`, `hooks/`, `stores/`, `types/`, `utils/` | each other, `api/`, `domain/` |
| `server/` | its own folder, `api/` (the contract types), `domain/` |
| `api/` | its own folder, `domain/`, `utils/` |
| `domain/` | only `domain/`: plain TypeScript, no React, Next.js or I/O, so it runs in the browser and on the server |

ESLint enforces these rules (`no-restricted-imports` in `eslint.config.js`), including "a feature never imports another feature" and "UI code never imports `server/`".

**Imports:** use `./` for files in the same folder or below it, and the `@/` alias (`src/`) for everything else: `import Logo from '@/components/logo/Logo.tsx'`. Never `../`.

### Where code goes

- **Code belongs to its feature first.** Put a component or hook in `features/<feature_name>/components` or `features/<feature_name>/hooks` when only that feature uses it. Deleting a feature's folder should then remove all of its code and leave no dead code behind.
- **Every component lives in its own folder.** This applies to shared components in `src/components/` and to feature components in `features/<feature_name>/components/`:
  - Name the folder after the component in snake_case, and the file in PascalCase: `components/button/Button.tsx`, `components/button_link/ButtonLink.tsx`, `features/welcome/components/gold_waves/GoldWaves.tsx`.
  - Put only that component's files in its folder: the component, its test (`ButtonLink.test.tsx`) and anything only it uses.
  - Import the component file directly (`import Logo from '@/components/logo/Logo.tsx'`). Don't add `index.ts` barrel files.
  - A feature's entry component (`<FeatureName>.tsx`) is the one exception: it stays at the root of its feature folder.
- **Move code into a shared folder only when a second feature needs it.** At that point, move it to `src/components/` or `src/hooks/`. Move a component's whole folder, not just its file.
- **API calls go through hooks where possible.** Write request functions in `src/api/` and wrap them in hooks in `src/api/hooks/`. Components use those hooks, not `fetch` or the request functions directly. Use a plain function only where a hook can't work, such as outside React.
- **Features don't import from other features.** Anything two features share goes in a shared folder.
- **Business rules go in `src/domain/`** when the page and the server both need them (the schedule, holidays, the WhatsApp message). Server-only logic goes in `src/server/`, never in a route file: a `route.ts` parses the request, calls `src/server/` and shapes the response.

### Types and tests

Types and tests live next to the code that uses them, the same way components and hooks do.

- **Props types stay in the component file** (`type Props = {...}`). Create a `types.ts` inside a feature only when several files in that feature use its types.
- **API types live in `src/api/`**, next to the request functions that use them. The contract shared with the server (requests, events) is its own file, such as `src/api/chatProtocol.ts`, which `src/server/` also imports. Features import API types from there, not from `src/types/`.
- **`src/types/` holds only shared types** that two or more features use and that aren't API types. Keep it small: a type used by only one feature belongs in that feature.
- **Work types out from code when possible** (`ReturnType`, `typeof`, or `z.infer` if a schema library is added) rather than writing the same type twice by hand.
- **Tests sit beside the file they test** as `*.test.ts` or `*.test.tsx` (for example, `BookingForm.tsx` and `BookingForm.test.tsx`), so a deleted feature takes its tests with it.

## Styling

All styling uses **Tailwind CSS v4**, loaded through `@tailwindcss/postcss` in `postcss.config.mjs`. There is no `tailwind.config.js`: the theme is set in CSS.

- **Style with utility classes in `className`.** Don't add per-component `.css` files, CSS modules or inline `style` objects. Use inline `style` only for values computed at runtime, such as an animation delay that depends on an index.
- **`src/index.css` is the only stylesheet.** It holds `@import 'tailwindcss'`, the `@theme` tokens, custom `@utility` classes and a small `@layer base`. Add new design tokens there, not as hard-coded values in components.
- **Use the theme tokens.** The site uses a light, warm palette. Colors: `cream` (page background), `surface` (cards, inputs, menus), `line` (borders), `ink` (text), `muted` (secondary text), `gold` (accents such as rings and borders), `gold-soft` (gold-tinted backgrounds), `gold-deep` (gold text, and filled controls, which plain `gold` is too light for), `on-gold` (text on `gold-deep` fills; use it instead of `text-white`) and `danger`. Fonts: `font-display` (headlines and brand names) and `font-sans` (all other text) are both IBM Plex Sans Condensed, self-hosted as WOFF2 in `src/assets/fonts/ibm_plex_sans_condensed/` with its license and declared with `@font-face` in `index.css`. Text is regular weight, with `font-semibold` or `font-bold` for emphasis; `font-thin` is reserved for the brand name in the sticky header. Only weights 100, 400, 600 and 700 are shipped, with no italics: add the file and `@font-face` rule before using another weight. There are no external font requests. Shadows: `shadow-card` and `shadow-card-hover`. Utilities: `container-page`, `bg-gold-gradient`, and `theme-light-only` / `theme-dark-only` (show an element in one theme only, for things that aren't color tokens, such as each theme's logo file). Use the `--header-height` variable for the sticky header.
- **Use arbitrary values (`text-[clamp(...)]`) only for one-offs.** If a value repeats, make it a theme token or an `@utility`.
- **Reuse styled elements through components, not `@apply`.** For example, `src/components/button_link/ButtonLink.tsx` provides the shared button styles. Inside one file, a class string used several times can be a `const` near the top of the file.
- **Light and dark themes** swap token values only. An inline script in `app/layout.tsx` sets `data-theme` on `<html>` before first paint, `ThemeProvider` (`src/stores/theme/`) reads and changes it (`useSyncExternalStore`, with a server snapshot of `light`), and `index.css` redefines the color and shadow tokens under `[data-theme='dark']`. The server can't know the theme, so markup must not depend on it: theme-specific content is rendered for both themes and hidden with the `theme-*-only` utilities. Use the tokens and both themes work: don't add `dark:` variants or hard-coded colors. Read or change the theme with `useTheme()`.
- **Keep the design mobile first:** write unprefixed classes for small screens and add `sm:`, `md:`, `lg:` for larger ones. Add `motion-reduce:` variants to animations.

## Commands

- `npm run dev`: start the Next.js dev server (page and APIs) on http://localhost:3000. Without the local backend, the appointments API answers 503.
- `aws amplifygen3 local run`: start the local backend (Postgres in Docker), apply `migrations/`, and run the dev server against it
- `npm run build`: type-check and build for production into `.next/`
- `npm start`: serve the production build locally
- `npm run lint`: run ESLint
- `npm test`: run the Vitest tests in `src/`

The chat needs Claude credentials: `ant auth login` or `ANTHROPIC_API_KEY` in `.env.local` (never commit it; see `.env.example`). Don't call the real API from tests or checks unless the user asks: it costs money. Chat API tests mock the assistant or the SDK client, so they make no API calls.

Tests use Vitest (`vitest.config.ts`, which resolves `@/` and stubs `server-only`) and sit beside the file they test. After a change, run `npm run lint`, `npm run build` and `npm test`.

## Toolchain notes

- **Next.js 16 (App Router, Turbopack).** Components are Server Components unless marked: the interactive entry points (`Header`, `DogCarousel`, `Appointment`, `Chat`, `ThemeProvider`, `themeContext.ts`) start with `'use client'`, and everything they import becomes client code. Keep static sections (`Services`, `Footer`, `Logo`, `BrandLockup`) on the server. A Server Component can't import a module that uses client-only React APIs (`createContext`, hooks): keep plain values in separate files (`stores/theme/theme.ts`). Image imports give `StaticImageData`: use `.src` for the URL. Pages use plain `<img>` elements, not `next/image`.
- **React 19 with the React Compiler** is enabled by `reactCompiler: true` in `next.config.ts`. Memoization is automatic, so don't add `useMemo`, `useCallback` or `React.memo` by hand unless profiling shows a need.
- **TypeScript 6** in bundler mode and strict (`tsconfig.json`, which covers `src/` and the config files, and defines the `@/` alias for `src/`). `verbatimModuleSyntax` is on, so import types with `import type`. `erasableSyntaxOnly` is on, so don't use `enum`, `namespace` or constructor parameter properties. `noUnusedLocals` and `noUnusedParameters` will fail `npm run build`. Imports include the file extension (for example `import Chat from '@/features/chat/Chat.tsx'`).
- **ESLint** uses a flat config with `eslint-config-next` (`core-web-vitals` and `typescript`, which include `react-hooks` and `typescript-eslint`). `@next/next/no-img-element` is off: the site uses plain `<img>`. A `route.ts` may export only route handlers and route config (`runtime`, `dynamic`, …).
- **Chat API stack:** the Anthropic TypeScript SDK (tool runner and `betaZodTool`) and Zod 4, which validates the environment (`src/server/env.ts`), request bodies and tool inputs. `src/domain/` must stay plain TypeScript with no dependencies.
- **Database stack:** `pg` with `@aws-amplifygen3/db-js` (`createDatabaseConnector().pgConfig()`), in `src/server/` only. No ORM: the queries are plain SQL in `appointmentStore.ts`. Never let a tool apply schema itself, and never put a `DATABASE_URL` in `.env*`: a deployment has none. `npm audit` reports `better-auth` (through `db-js` → `auth-js`), an advisory about phone-number sign-in, which this app doesn't use.
- Static assets go in `public/` (served from the root URL) or `src/assets/` (imported in code).
- **Brand logo:** `src/assets/logo-emblem.png` is the client's circular poodle emblem, in gold on a transparent background, rendered by `src/components/logo/Logo.tsx`. `public/favicon.png` is the same emblem at 64 px. The client's original files are gold on black. They were converted for the light theme: the black became transparent and the gold was deepened, with the shape left unchanged. The black-background originals are in the git history. The full lockup (emblem, "SHDS" monogram, name and tagline) is the welcome section's `h1`, rendered by `features/welcome/components/brand_lockup/BrandLockup.tsx`, which renders both theme files and hides the other theme's one with `theme-light-only` / `theme-dark-only` (lazy loading, so only the visible one downloads): `src/assets/logo-lockup-light.webp` (from the client's gold-on-white version) and `logo-lockup-dark.webp` (from the gold-on-black one), each with a half-size `-sm` copy for `srcset`. Both had their background made transparent (color to alpha, so edges and the gold gradient are unchanged) and share one canvas size, 1164 × 697. Don't redraw the logo in SVG or CSS.
- **Photos** are 4:5 portrait WebP files: `src/assets/services/` (960 × 1200, one per service in `features/services/services.ts`) and `src/assets/recent_dogs/` (800 × 1000, listed in `features/welcome/recentDogs.ts`, shown in the welcome carousel).
