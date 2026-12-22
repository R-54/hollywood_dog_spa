# Salón Hollywood Dog Spa

Single-page website for **Salón Hollywood Dog Spa**, a dog grooming salon, with a Node server for its AI chat assistant. The site is in Spanish and has three sections:

- **Inicio**: the welcome section, with a photo carousel of recently groomed dogs.
- **Servicios**: one card per service (grooming, baths, haircuts).
- **Citas**: an appointment form. There is no booking database: a valid form opens WhatsApp with the appointment details, ready for the customer to send to the salon. Holidays are shown as closed days.

A floating **chat** button opens an assistant powered by Claude. It answers questions about the salon (services, address, hours) and helps book appointments: it checks the schedule, then shows a button that sends the request to the salon on WhatsApp, where staff confirm it.

## Tech stack

- [React 19](https://react.dev) with the [React Compiler](https://react.dev/learn/react-compiler) and TypeScript
- [Vite 8](https://vite.dev)
- [Tailwind CSS v4](https://tailwindcss.com), with the theme defined in `src/index.css`
- ESLint and [Vitest](https://vitest.dev)
- Chat server (`server/`): Node with [Fastify](https://fastify.dev), the [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript) and [Zod](https://zod.dev)

There is no router or state library.

## Getting started

You need [Node.js](https://nodejs.org) 24 or later. The chat server runs TypeScript directly, which needs Node 24; the website alone also builds on Node 20.19+ or 22.12+.

### Website

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173). The site works without the chat server, but the chat then shows a connection error.

| Command           | What it does                                          |
| ----------------- | ----------------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload                  |
| `npm run build`   | Type-check, then build the production site to `dist/` |
| `npm run preview` | Serve the production build locally                    |
| `npm run lint`    | Run ESLint (website, server and `shared/`)            |
| `npm test`        | Run the website's and `shared/`'s tests               |

### Chat server

The chat needs the server running alongside the website. In a second terminal:

```bash
cd server
npm install
cp .env.example .env   # optional: every setting has a default
ant auth login         # or set ANTHROPIC_API_KEY in server/.env
npm run dev
```

The server listens on http://localhost:8787 and restarts when you change its code. Vite forwards the site's `/api` requests to it, so open the website as usual and use the chat.

For Claude credentials, either sign in with the Anthropic CLI (`ant auth login`, no key to copy), or create an API key in the [Claude Console](https://platform.claude.com) and put it in `server/.env` as `ANTHROPIC_API_KEY`. Production needs an API key.

Run these from `server/`:

| Command             | What it does                                                     |
| ------------------- | ---------------------------------------------------------------- |
| `npm run dev`       | Start the server with file watching, reading `.env` if present   |
| `npm run build`     | Bundle the server into `dist/index.mjs` for production           |
| `npm start`         | Start the bundled server (after `npm run build`)                 |
| `npm test`          | Run the server's tests (Claude is mocked: no API calls, no cost) |
| `npm run typecheck` | Type-check the server and `shared/`                              |

To check it's up: `curl http://localhost:8787/api/health` answers `{"status":"ok"}`. See [server/README.md](server/README.md) for the settings, how the server is organized and how to add tools to the assistant.

## Project structure

```
src/                 # the website
├── features/        # one folder per page section (plus header, footer and chat)
│   ├── welcome/     # title, buttons and the dog carousel
│   ├── services/    # service cards
│   ├── appointment/ # booking form
│   ├── chat/        # chat button and window
│   ├── header/
│   └── footer/
├── api/             # requests to the chat server
├── components/      # components shared by several sections (buttons, logo, icons)
├── assets/          # logo and photos
├── utils/           # constants
├── App.tsx          # puts the sections together
└── index.css        # Tailwind import, theme colors, fonts and shared utilities
shared/              # used by both the website and the server: business details, schedule, holidays
server/              # the chat server (see server/README.md)
```

Code belongs to the section that uses it and moves to a shared folder only when a second section needs it. See [CLAUDE.md](CLAUDE.md) for the full conventions: folder and file naming, where types and tests go, and the styling rules.

## Editing the content

| To change                                                                       | Edit                                   |
| ------------------------------------------------------------------------------- | -------------------------------------- |
| Business name, phone, WhatsApp, email, address, opening hours and social links  | `shared/business.ts`                   |
| Service names and descriptions                                                  | `shared/business.ts`                   |
| Service photos                                                                  | `src/features/services/services.ts`    |
| Carousel photos and their descriptions                                          | `src/features/welcome/recentDogs.ts`   |
| Appointment times                                                               | `shared/schedule.ts`                   |
| Holidays and other closed days                                                  | `shared/holidays.ts`                   |
| What the chat assistant says and how                                            | `server/src/assistant/systemPrompt.ts` |
| Colors and fonts                                                                | `src/index.css` (the `@theme` block)   |

The website and the chat assistant read the same files in `shared/`, so they always agree. After a change, rebuild the site and restart the server.

### Photos

All photos are 4:5 portrait WebP files:

- **Carousel**: 800 × 1000, in `src/assets/recent_dogs/`. To add a dog, save the photo there, then import it in `recentDogs.ts` and add an entry with a short description (`alt`) for screen readers.
- **Services**: 960 × 1200, in `src/assets/services/`. Keep the dog's face in the upper third: the bottom of the photo fades into the card's text.

Aim for about 100–130 KB per photo. Most image editors and tools such as [Squoosh](https://squoosh.app) can export WebP.

## Before launch

These are still placeholders (each is marked with a `TODO` in the code):

- Contact details, address, opening hours and social links in `shared/business.ts`
- Service descriptions in `shared/business.ts`
- Appointment times in `shared/schedule.ts` (keep them in step with the opening hours)

## Deployment

The site and the chat server deploy together to [AWS Amplify Gen 3](https://aws.amazon.com/amplify/), as configured in `amplify.jsonc`: requests under `/api` go to the server and everything else is the static site, on one domain. You need the AWS CLI v2 (it includes `aws amplifygen3`) and AWS credentials (`aws login`).

```bash
aws amplifygen3 create --name hollywood-dog-spa   # once: creates the app (the name is in its URL)
printf %s "$ANTHROPIC_API_KEY" | aws amplifygen3 var set ANTHROPIC_API_KEY --secret -e preview -e production
openssl rand -base64 48 | tr -d '\n' | aws amplifygen3 var set SESSION_SECRET --secret -e preview -e production
aws amplifygen3 var set TRUST_PROXY 4 -e preview -e production
aws amplifygen3 deploy                            # to the preview environment; prints its URL
aws amplifygen3 deploy -e production              # once preview works
```

To deploy on every push instead, connect the GitHub repository: `aws amplifygen3 app edit --git . --git-branch main`. More in [server/README.md](server/README.md#deploying), including hosting the server elsewhere.
