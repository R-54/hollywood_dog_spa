# Chat server

The backend of the website's chat assistant. It keeps each visitor's conversation, sends it to
Claude with the salon's information and two tools (check availability, prepare a booking), and
streams the reply back to the chat widget. A finished booking becomes a WhatsApp link that the
visitor sends to the salon, where staff confirm it and carry on the conversation.

## Setup

Requires Node 24 or later. The server runs TypeScript directly (Node strips the types), so there is no build step.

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
| `npm start` | Start for production |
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
├── sessions/                # SessionStore interface and its in-memory version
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

- `POST /api/chat` takes `{ sessionId?, message }` and answers with server-sent events: `session`,
  `delta`, `handoff`, `done` or `error`. The contract is in `shared/chatProtocol.ts`.
- The server owns the conversation. The browser only sends the new message, so it can't rewrite
  what the assistant said or the tools returned.
- Availability, holidays and the WhatsApp message come from `shared/`, the same code the booking form uses.
- The assistant re-checks every booking on the server before making the link, and the link is
  built by the server, never written by the model.
- Limits: requests per minute per IP, one reply at a time per session, `MAX_USER_TURNS` messages per
  session, a 500-character message limit and a 6-request cap per reply.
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

Run one Node process behind HTTPS with `ANTHROPIC_API_KEY`, `HOST=0.0.0.0`, `ALLOWED_ORIGINS` set to
the website's URL, and `TRUST_PROXY=true` if it sits behind a proxy. Point the website at it with
`VITE_CHAT_API_URL`, or serve both from one origin and route `/api` to this server. Proxies must not
buffer `text/event-stream` responses.

Conversations live in memory: they are lost on restart, and they aren't shared between processes.
To run more than one instance, implement `SessionStore` (and the per-session lock in
`chatService.ts`) on a shared store such as Redis.
