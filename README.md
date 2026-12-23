# Salón Hollywood Dog Spa

Single-page website for **Salón Hollywood Dog Spa**, a dog grooming salon, with an AI chat assistant. The site is in Spanish and has three sections:

- **Inicio**: the welcome section, with a photo carousel of recently groomed dogs.
- **Servicios**: one card per service (grooming, baths, haircuts).
- **Citas**: an appointment form. A valid form opens WhatsApp with the appointment details, ready for the customer to send to the salon, and records the request in the salon's database. Holidays are shown as closed days.

A floating **chat** button opens an assistant powered by Claude. It answers questions about the salon (services, address, hours) and helps book appointments: it checks the schedule, then shows a button that sends the request to the salon on WhatsApp, where staff confirm it. Clicking that button records the request too.

Each recorded request is a row in `appointment_requests`, in the app's Amplify Postgres database (`POST /api/appointments`). The page sends every booking with an idempotency key, so retries and repeated clicks record it once. Recording never holds up WhatsApp: if the database is down, the booking still reaches the salon there.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) with [React 19](https://react.dev), the [React Compiler](https://react.dev/learn/react-compiler) and TypeScript
- [Tailwind CSS v4](https://tailwindcss.com), with the theme defined in `src/index.css`
- ESLint and [Vitest](https://vitest.dev)
- Chat API (`src/app/api/chat/` and `src/server/`): a Next.js route handler with the [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript) and [Zod](https://zod.dev)
- Appointments API (`src/app/api/appointments/`): the Amplify Gen 3 backend's managed PostgreSQL, through `@aws-amplifygen3/db-js` and `pg`. The schema is the SQL in `migrations/`.

There is no state or data-fetching library.

## Getting started

You need [Node.js](https://nodejs.org) 20.9 or later.

```bash
npm install
ant auth login   # or put ANTHROPIC_API_KEY in .env.local (see .env.example)
npm run dev
```

Then open http://localhost:3000. The page and the chat API run in the same server, so there's nothing else to start. Without Claude credentials the site works, but the chat answers with an error message.

For Claude credentials, either sign in with the Anthropic CLI (`ant auth login`, no key to copy), or create an API key in the [Claude Console](https://platform.claude.com) and put it in `.env.local` as `ANTHROPIC_API_KEY`. Production needs an API key.

| Command         | What it does                                                    |
| --------------- | --------------------------------------------------------------- |
| `npm run dev`   | Start the dev server with hot reload                            |
| `npm run build` | Type-check and build for production (into `.next/`)             |
| `npm start`     | Serve the production build locally                              |
| `npm run lint`  | Run ESLint                                                      |
| `npm test`      | Run the tests (Claude is mocked: no API calls, no cost)         |

To check the server is up: `curl http://localhost:3000/api/health` answers `{"status":"ok"}`.

## Project structure

```
src/
├── app/             # routing only: layout.tsx, page.tsx, and api/ (chat/, health/) route handlers
├── features/        # one folder per page section (plus header, footer and chat)
│   ├── welcome/     # title, buttons and the dog carousel
│   ├── services/    # service cards
│   ├── appointment/ # booking form
│   ├── chat/        # chat button and window
│   ├── header/
│   └── footer/
├── components/      # components shared by several sections (buttons, logo, icons)
├── stores/          # the light/dark theme
├── utils/           # UI constants
├── api/             # the browser–server chat contract and the browser's client for it
├── server/          # server-only code: the chat assistant, HTTP helpers, settings, logging
├── domain/          # the salon's business rules, used by the page and the server
├── assets/          # logo, photos and fonts
└── index.css        # Tailwind import, theme colors, fonts and shared utilities
```

The code is layered: `app/` puts things together; UI code (`features/` and the shared UI folders) and `server/` never import each other; both build on `api/` (the contract) and `domain/` (plain business rules with no framework code). Code belongs to the section that uses it and moves to a shared folder only when a second section needs it. Imports use the `@/` alias for `src/`. ESLint enforces the layer rules. See [CLAUDE.md](CLAUDE.md) for the full conventions.

## How the chat works

`POST /api/chat` takes `{ history?, message }` and streams the reply as server-sent events (`delta`, `handoff`, `done`, `error`); the contract is `src/api/chatProtocol.ts`.

- `src/app/api/chat/route.ts` handles HTTP: the rate limit (20 messages a minute per visitor, per server instance), request validation, and the event stream.
- `src/server/chat/chatTurn.ts` answers one message. It gives each reply 25 seconds, under the hosting's 60-second limit; after that the visitor gets a "please ask again" message. It also turns refusals and failures into friendly messages.
- `src/server/chat/assistant.ts` sends the chat to Claude (`claude-haiku-5-5` at low effort by default) with the SDK's tool runner, which runs the tools Claude asks for and loops until it answers (at most 6 requests).
- `src/server/chat/tools.ts` has the two tools: `get_availability` (today's date at the salon, open days and times, holidays) and `prepare_appointment` (re-checks the slot and the phone, then builds the WhatsApp link). Every booking is checked on the server, and the link is built by the server, never written by the model.
- `src/server/chat/systemPrompt.ts` holds the assistant's instructions, built from `src/domain/business.ts`. They keep it to the salon's topics.
- **The server stores no conversations.** The browser sends the last 20 messages as plain text with each new one, and the server checks them. Any server instance can then answer any message, which on-demand hosting needs. Logs record token usage per reply, never what visitors write.

**Adding a tool:** define it with `betaZodTool` in `src/server/chat/tools.ts` and return it from `createTools`. The Zod schema is both what Claude sees and the validation before `run`. Throw an `Error` for anything the model can fix (a closed day, a bad phone): the message goes back to the model. Then say when to use it in `systemPrompt.ts` and add tests to `tools.test.ts`.

Settings (all optional, in `.env.local` locally), validated in `src/server/env.ts`: `CLAUDE_MODEL`, `CLAUDE_EFFORT` and `TRUST_PROXY_HOPS`. See `.env.example`.

## Editing the content

| To change                                                                       | Edit                                   |
| ------------------------------------------------------------------------------- | -------------------------------------- |
| Business name, phone, WhatsApp, email, address, opening hours and social links  | `src/domain/business.ts`               |
| Service names and descriptions                                                  | `src/domain/business.ts`               |
| Service photos                                                                  | `src/features/services/services.ts`    |
| Carousel photos and their descriptions                                          | `src/features/welcome/recentDogs.ts`   |
| Appointment times                                                               | `src/domain/schedule.ts`               |
| Holidays and other closed days                                                  | `src/domain/holidays.ts`               |
| What the chat assistant says and how                                            | `src/server/chat/systemPrompt.ts`      |
| Colors and fonts                                                                | `src/index.css` (the `@theme` block)   |

The page and the chat assistant read the same files in `src/domain/`, so they always agree. Changes show up on the next build and deploy.

### Photos

All photos are 4:5 portrait WebP files:

- **Carousel**: 800 × 1000, in `src/assets/recent_dogs/`. To add a dog, save the photo there, then import it in `recentDogs.ts` and add an entry with a short description (`alt`) for screen readers.
- **Services**: 960 × 1200, in `src/assets/services/`. Keep the dog's face in the upper third: the bottom of the photo fades into the card's text.

Aim for about 100–130 KB per photo. Most image editors and tools such as [Squoosh](https://squoosh.app) can export WebP.

## Before launch

These are still placeholders (each is marked with a `TODO` in the code):

- Contact details, address, opening hours and social links in `src/domain/business.ts`
- Service descriptions in `src/domain/business.ts`
- Appointment times in `src/domain/schedule.ts` (keep them in step with the opening hours)

## Deployment

The app deploys to [AWS Amplify Gen 3](https://aws.amazon.com/amplify/), as configured in `amplify.jsonc`: the Next.js adapter builds it, the page is served from the CDN and the chat API runs as on-demand functions, on one domain. You need the AWS CLI v2 (it includes `aws amplifygen3`) and AWS credentials (`aws login`).

```bash
aws amplifygen3 create --name hollywood-dog-spa   # once: creates the app (the name is in its URL)
printf %s "$ANTHROPIC_API_KEY" | aws amplifygen3 var set ANTHROPIC_API_KEY --secret -e preview -e production
aws amplifygen3 var set TRUST_PROXY_HOPS 4 -e preview -e production
aws amplifygen3 deploy                            # to the preview environment; prints its URL (the first one also creates the database)
aws amplifygen3 deploy -e production              # once preview works
```

Each deploy applies new files in `migrations/` to that environment's database; production gets its own, empty one. To look at the stored requests: `aws amplifygen3 db query "select * from appointment_requests order by created_at desc limit 20" -e <env>`.

To run the database locally, start Docker, then run `aws amplifygen3 local run` (it applies the migrations and starts the dev server). `npm run dev` alone works too, without recording requests: the API answers 503 and the page carries on.

Settings take effect on the next deploy. Logs: `aws amplifygen3 logs -e <env>`. To deploy on every push instead, connect the GitHub repository: `aws amplifygen3 app edit --git . --git-branch main`.

To package locally the way Amplify does, run `npx @aws-amplifygen3/adapter-nextjs` and look in `.amplify/`. On Windows, run it outside a OneDrive-synced folder, since OneDrive can block the adapter's final rename.
