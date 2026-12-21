# Salón Hollywood Dog Spa

Single-page website for **Salón Hollywood Dog Spa**, a dog grooming salon. The site is in Spanish and has three sections:

- **Inicio**: the welcome section, with a photo carousel of recently groomed dogs.
- **Servicios**: one card per service (grooming, baths, haircuts).
- **Citas**: an appointment form. There is no booking backend yet: a valid form opens WhatsApp with the appointment details, ready for the customer to send to the salon.

## Tech stack

- [React 19](https://react.dev) with the [React Compiler](https://react.dev/learn/react-compiler) and TypeScript
- [Vite 8](https://vite.dev)
- [Tailwind CSS v4](https://tailwindcss.com), with the theme defined in `src/index.css`
- ESLint

There is no router, state library or test runner.

## Getting started

You need [Node.js](https://nodejs.org) 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

| Command           | What it does                                          |
| ----------------- | ----------------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload                  |
| `npm run build`   | Type-check, then build the production site to `dist/` |
| `npm run preview` | Serve the production build locally                    |
| `npm run lint`    | Run ESLint                                            |

## Project structure

```
src/
├── features/        # one folder per page section (plus header and footer)
│   ├── welcome/     # title, buttons and the dog carousel
│   ├── services/    # service cards
│   ├── appointment/ # booking form
│   ├── header/
│   └── footer/
├── components/      # components shared by several sections (buttons, logo, icons)
├── assets/          # logo and photos
├── utils/           # business details and constants
├── App.tsx          # puts the sections together
└── index.css        # Tailwind import, theme colors, fonts and shared utilities
```

Code belongs to the section that uses it and moves to a shared folder only when a second section needs it. See [CLAUDE.md](CLAUDE.md) for the full conventions: folder and file naming, where types and tests go, and the styling rules.

## Editing the content

| To change                                                                | Edit                                     |
| ------------------------------------------------------------------------ | ---------------------------------------- |
| Business name, phone, WhatsApp, email, address, opening hours and social links | `src/utils/constants.ts`         |
| Services: names, descriptions and photos                                 | `src/features/services/services.ts`      |
| Carousel photos and their descriptions                                   | `src/features/welcome/recentDogs.ts`     |
| Bookable days and appointment times                                      | `src/features/appointment/schedule.ts`   |
| Colors and fonts                                                         | `src/index.css` (the `@theme` block)     |

### Photos

All photos are 4:5 portrait WebP files:

- **Carousel**: 800 × 1000, in `src/assets/recent_dogs/`. To add a dog, save the photo there, then import it in `recentDogs.ts` and add an entry with a short description (`alt`) for screen readers.
- **Services**: 960 × 1200, in `src/assets/services/`. Keep the dog's face in the upper third: the bottom of the photo fades into the card's text.

Aim for about 100–130 KB per photo. Most image editors and tools such as [Squoosh](https://squoosh.app) can export WebP.

## Before launch

These are still placeholders (each is marked with a `TODO` in the code):

- Contact details, address, opening hours and social links in `src/utils/constants.ts`
- Appointment times in `src/features/appointment/schedule.ts` (keep them in step with the opening hours)
- Service descriptions in `src/features/services/services.ts`

## Deployment

`npm run build` produces a static site in `dist/`. Upload that folder to any static host, such as Netlify, Vercel, GitHub Pages or AWS Amplify. No server is needed.
