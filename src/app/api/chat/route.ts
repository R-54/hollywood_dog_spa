import { z } from 'zod';
import {
  MAX_HISTORY_MESSAGES,
  MAX_HISTORY_TEXT_LENGTH,
  MAX_MESSAGE_LENGTH,
  type ChatStreamEvent,
} from '@/api/chatProtocol.ts';
import { runChatTurn } from '@/server/chat/chatTurn.ts';
import { env } from '@/server/env.ts';
import { eventStreamResponse } from '@/server/http/eventStream.ts';
import { clientKey, createRateLimiter } from '@/server/http/rateLimit.ts';

/*
 * `POST /api/chat` (CHAT_ENDPOINT): the HTTP side of the chat. It limits the rate, validates the
 * request and streams the reply as server-sent events; src/server/chat/ does the rest.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A request carries the recent chat: at most 20 messages of 4,000 characters. */
const MAX_BODY_LENGTH = 512 * 1024;
const RATE_LIMIT_PER_MINUTE = 20;

const allowRequest = createRateLimiter(RATE_LIMIT_PER_MINUTE);

const ChatRequestSchema = z.strictObject({
  history: z
    .array(
      z.strictObject({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(MAX_HISTORY_TEXT_LENGTH),
      }),
    )
    .max(MAX_HISTORY_MESSAGES)
    .default([]),
  message: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
});

export async function POST(request: Request) {
  if (!allowRequest(clientKey(request.headers, env.TRUST_PROXY_HOPS))) {
    return Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'retry-after': '60' } });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_LENGTH) return Response.json({ error: 'too_large' }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  }
  const body = ChatRequestSchema.safeParse(json);
  if (!body.success) {
    return Response.json(
      { error: 'invalid_request', details: z.flattenError(body.error).fieldErrors },
      { status: 400 },
    );
  }

  return eventStreamResponse<ChatStreamEvent>(request.signal, (send, signal) => runChatTurn(body.data, send, signal));
}
