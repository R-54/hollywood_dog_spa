# Chat server

The backend of the website's chat assistant. It keeps each visitor's conversation, sends it to
Claude with the salon's information and two tools (check availability, prepare a booking), and
streams the reply back to the chat widget. A finished booking becomes a WhatsApp link that the
visitor sends to the salon, where staff confirm it and carry on the conversation.

## Setup

Requires Node 24 or later. In development Node runs the TypeScript directly (it strips the types); for
production, `npm run build` bundles the server into `dist/index.mjs` with esbuild.

```sh
cd server
npm install
cp .env.example .env    # optional: every variable has a default
ant auth login          # or set ANTHROPIC_API_KEY in .env
npm run dev             # http://localhost:8787, restarts on changes
```

In another terminal, run `npm run dev` at the repo root. Vite proxies `/api` to this server.

| Command | What it does |
|---|---|
| `npm run dev` | Start with file watching, reading `.env` if present |
| `npm run build` | Bundle the server into `dist/index.mjs` (with `shared/`; packages stay in `node_modules`) |
| `npm start` | Start the bundle, for production (run `npm run build` first) |
| `npm run typecheck` | Type-check the server and `shared/` |
| `npm test` | Run the tests (Claude is mocked, so they cost nothing) |

## How it works

```
src/
├── index.ts                 # composition root: builds the dependencies, listens, shuts down cleanly
├── app.ts                   # the Fastify app: CORS, rate limit, routes
├── config.ts                # environment variables, validated at start-up
├── http/                    # transport only: no business rules
│   ├── routes/              # chatRoute (+ test), healthRoute
│   └── sse.ts               # server-sent events writer
├── chat/
│   └── chatService.ts       # sessions, limits, errors → events for the visitor
├── assistant/
│   ├── assistant.ts         # the Assistant interface chatService depends on
│   ├── claudeAssistant.ts   # its Claude implementation: the streaming tool-use loop (+ test)
│   ├── systemPrompt.ts      # the assistant's instructions, from shared/business.ts
│   └── tools/
│       ├── defineTool.ts    # defineTool(), ToolError, ToolContext
│       ├── toolset.ts       # the registry (TOOLS) and how a tool call is run (+ test)
│       ├── schemas.ts       # input fields several tools share
│       ├── get_availability/getAvailability.ts           (+ test)
│       └── prepare_appointment/prepareAppointment.ts     (+ test)
├── sessions/                # the Session type and the encrypted session tokens
└── lib/                     # clock and logger types
```

Dependencies point inward: `http` → `chat` → `assistant` (interface) ← `claudeAssistant`. Only
`index.ts` knows the concrete classes, so the store or the model provider can change without
touching the chat service, and tests swap in fakes.

### Adding a tool

1. Create `src/assistant/tools/<tool_name>/<toolName>.ts` exporting `defineTool({ name, description, schema, run })`.
   The Zod `schema` is both the JSON Schema Claude sees and the validation before `run`. `run` gets
   the validated input and a `ToolContext` (clock, handoff), and may be async.
2. Throw `ToolError` for anything the model can fix (a closed day, a bad phone): its message goes back to
   the model. Any other error fails the reply.
3. Add it to `TOOLS` in `toolset.ts`, mention when to use it in `systemPrompt.ts`, and put its test
   beside it (`createTestContext()` in `testContext.ts` gives a fixed clock).

- `POST /api/chat` takes `{ sessionToken?, message }` and answers with server-sent events: `delta`,
  `handoff`, `session`, `done` or `error`. The contract is in `shared/chatProtocol.ts`.
- **The server stores no conversations.** After each reply it seals the conversation into a token
  (compressed, then encrypted and authenticated with AES-256-GCM using `SESSION_SECRET`) and sends it
  in the `session` event; the browser sends it back with the next message. The visitor can't read
  or change it: a changed, expired (`SESSION_TTL_MINUTES`) or foreign token just starts a new
  conversation. So any server instance can answer any message, which serverless hosting needs.
  Changing `SESSION_SECRET` ends every open conversation.
- Availability, holidays and the WhatsApp message come from `shared/`, the same code the booking form uses.
- The assistant re-checks every booking on the server before making the link, and the link is
  built by the server, never written by the model.
- Limits: requests per minute per IP (per instance), `MAX_USER_TURNS` messages per conversation, a
  500-character message limit, a 6-request cap per reply, and `TURN_TIMEOUT_SECONDS` per reply, after
  which the visitor gets a "please ask again" message instead of the hosting cutting the request off.
  The chat widget sends one message at a time.
- Logs carry token usage per reply, but never what visitors write.

## Changing what the assistant knows

- **Business details and services:** `shared/business.ts`.
- **Opening times:** `SLOTS_BY_WEEKDAY` in `shared/schedule.ts`, and `BUSINESS.hours` to match.
- **Holidays and closures:** `shared/holidays.ts`. Add or remove entries in `HOLIDAY_RULES`, close a
  single date with `EXTRA_CLOSED_DATES`, or open on a holiday with `EXTRA_OPEN_DATES`.
- **Tone and rules:** `src/assistant/systemPrompt.ts`.
- **Tools:** `src/assistant/tools/` (see Adding a tool).

Restart the server after a change. The website picks up the same changes on its next build.

## Deploying

The site and this server deploy together to **AWS Amplify Gen 3**, configured in `amplify.jsonc` at
the repo root. Amplify's build installs both packages, bundles the server (`npm run build` here),
builds the website, and packages both with the Node.js adapter (`@aws-amplifygen3/adapter-nodejs`):
requests under `/api` go to this server, and everything else is served from `dist/`. One domain, so no
CORS or `VITE_CHAT_API_URL` is needed.

The server runs as on-demand functions: instances start and stop with traffic and several can run at
once (hence the session tokens), and each request has a time limit (hence `TURN_TIMEOUT_SECONDS`,
25 s by default). Replies stream as server-sent events. The launcher sets `HOST`, `PORT` and
`NODE_ENV=production`.

Settings for each Amplify environment (they take effect on the next deploy):

```sh
printf %s "$ANTHROPIC_API_KEY" | aws amplifygen3 var set ANTHROPIC_API_KEY --secret -e production
openssl rand -base64 48 | tr -d '\n' | aws amplifygen3 var set SESSION_SECRET --secret -e production
aws amplifygen3 var set TRUST_PROXY 4 -e production
```

Then `aws amplifygen3 deploy` (to the `preview` environment) and, once checked, `aws amplifygen3
deploy -e production`. Logs: `aws amplifygen3 logs -e <env>` (runtime logs are the server's JSON lines).

To package locally the way Amplify does: `npm ci && npm ci --prefix server`, then the `deploy.build`
command from `amplify.jsonc`, and look in `.amplify/`. On Windows, run it outside a OneDrive-synced
folder (OneDrive can block the adapter's final rename), and in Git Bash set `MSYS_NO_PATHCONV=1` so
`/api` isn't turned into a Windows path.

**Another host:** any Node 24 host works with `npm ci && npm run build && npm start` in `server/`
behind HTTPS, with `SESSION_SECRET`, `ANTHROPIC_API_KEY`, `HOST=0.0.0.0`, `ALLOWED_ORIGINS` set to the
website's URL and `TRUST_PROXY` set for its proxies. Build the site with `VITE_CHAT_API_URL` pointing
at the server. Proxies must not buffer `text/event-stream` responses.
