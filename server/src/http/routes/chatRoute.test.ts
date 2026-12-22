import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatStreamEvent } from '../../../../shared/chatProtocol.ts';
import { buildApp } from '../../app.ts';
import type { Assistant, TurnResult } from '../../assistant/assistant.ts';
import { createChatService } from '../../chat/chatService.ts';
import { createSessionTokens } from '../../sessions/sessionTokens.ts';

const USAGE = { requests: 1, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };

/** An assistant that replies "Hola mundo", or runs `behavior` instead. */
function fakeAssistant(behavior?: Assistant['runTurn']) {
  const runTurn = vi.fn<Assistant['runTurn']>(
    behavior ??
      (async (_conversation, callbacks): Promise<TurnResult> => {
        callbacks.onText('Hola');
        callbacks.onText(' mundo');
        return { status: 'completed', messages: [{ role: 'assistant', content: 'Hola mundo' }], usage: USAGE };
      }),
  );
  return { runTurn };
}

let now = new Date('2026-12-22T15:00:00Z');
const clock = { now: () => now };
const apps: Awaited<ReturnType<typeof buildApp>>[] = [];

async function setup(assistant: Assistant = fakeAssistant(), { maxUserTurns = 40, turnTimeoutMs = 5_000 } = {}) {
  const tokens = createSessionTokens({ secret: 'test-secret-with-at-least-32-characters!', ttlMs: 30 * 60_000, clock });
  const chatService = createChatService({ tokens, assistant, maxUserTurns, turnTimeoutMs });
  const app = await buildApp({
    config: { ALLOWED_ORIGINS: ['http://localhost:5173'], TRUST_PROXY: 4, LOG_LEVEL: 'silent', RATE_LIMIT_PER_MINUTE: 100 },
    chatService,
  });
  apps.push(app);
  const send = async (body: unknown) => {
    const response = await app.inject({ method: 'POST', url: '/api/chat', payload: body as object });
    return { response, events: parseEvents(response.body) };
  };
  return { app, send };
}

const parseEvents = (body: string): ChatStreamEvent[] =>
  body
    .split('\n\n')
    .map((block) => block.split('\n').find((line) => line.startsWith('data: ')))
    .filter((line): line is string => line !== undefined)
    .map((line) => JSON.parse(line.slice(6)));

/** The token in a reply's `session` event. */
const tokenOf = (events: ChatStreamEvent[]) => {
  const event = events.find((candidate) => candidate.type === 'session');
  if (!event || event.type !== 'session') throw new Error('No session event');
  return event.token;
};

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  now = new Date('2026-12-22T15:00:00Z');
});

describe('POST /api/chat', () => {
  it('streams the reply and carries the conversation in the session token', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);

    const first = await send({ message: 'Hola' });
    expect(first.response.statusCode).toBe(200);
    expect(first.response.headers['content-type']).toContain('text/event-stream');
    expect(first.events.map((event) => event.type)).toEqual(['delta', 'delta', 'session', 'done']);

    const second = await send({ sessionToken: tokenOf(first.events), message: '¿Qué servicios tienen?' });
    expect(second.events.map((event) => event.type)).toEqual(['delta', 'delta', 'session', 'done']);
    expect(assistant.runTurn.mock.calls[1]![0]).toEqual([
      { role: 'user', content: 'Hola' },
      { role: 'assistant', content: 'Hola mundo' },
      { role: 'user', content: '¿Qué servicios tienen?' },
    ]);
  });

  it('does not put the conversation in readable form in the token', async () => {
    const { send } = await setup();
    const { events } = await send({ message: 'Mi teléfono es 5512345678' });
    const token = tokenOf(events);
    expect(token).not.toContain('5512345678');
    expect(Buffer.from(token, 'base64url').toString('latin1')).not.toContain('5512345678');
  });

  it('starts over when the token was tampered with', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);
    const token = tokenOf((await send({ message: 'Hola' })).events);
    const tampered = `${token.slice(0, -4)}${token.slice(-4) === 'AAAA' ? 'BBBB' : 'AAAA'}`;

    const { response } = await send({ sessionToken: tampered, message: 'Hola otra vez' });
    expect(response.statusCode).toBe(200);
    expect(assistant.runTurn.mock.calls[1]![0]).toEqual([{ role: 'user', content: 'Hola otra vez' }]);
  });

  it('starts over when the token expired', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);
    const token = tokenOf((await send({ message: 'Hola' })).events);

    now = new Date(now.getTime() + 31 * 60_000);
    await send({ sessionToken: token, message: 'Hola otra vez' });
    expect(assistant.runTurn.mock.calls[1]![0]).toEqual([{ role: 'user', content: 'Hola otra vez' }]);
  });

  it('sends the booking handoff', async () => {
    const handoff = {
      whatsappUrl: 'https://wa.me/525500000000?text=hola',
      summary: { dayLabel: 'Lunes, 28 de diciembre', timeLabel: '10:00 a.m.', dogName: 'Toby', ownerName: 'Ana', phone: '5512345678' },
    };
    const { send } = await setup(
      fakeAssistant(async (_conversation, callbacks) => {
        callbacks.onHandoff(handoff);
        callbacks.onText('Listo');
        return { status: 'completed', messages: [{ role: 'assistant', content: 'Listo' }], usage: USAGE };
      }),
    );
    expect((await send({ message: 'Sí, son correctos' })).events).toContainEqual({ type: 'handoff', handoff });
  });

  it.each([
    ['an empty message', { message: '   ' }],
    ['a message that is too long', { message: 'a'.repeat(501) }],
    ['an empty session token', { sessionToken: '', message: 'Hola' }],
    ['an unknown field', { message: 'Hola', history: [] }],
  ])('rejects %s', async (_case, body) => {
    const { send } = await setup();
    expect((await send(body)).response.statusCode).toBe(400);
  });

  it('stops answering after the per-session limit', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant, { maxUserTurns: 1 });
    const token = tokenOf((await send({ message: 'Hola' })).events);

    const { events } = await send({ sessionToken: token, message: 'Otra pregunta' });
    expect(events).toEqual([expect.objectContaining({ type: 'error', code: 'session_limit' })]);
    expect(assistant.runTurn).toHaveBeenCalledOnce();
  });

  it('answers a refusal politely, without a new token', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);
    assistant.runTurn.mockResolvedValueOnce({ status: 'refused', usage: USAGE });

    const { events } = await send({ message: 'Algo fuera de lugar' });
    expect(events.map((event) => event.type)).toEqual(['delta', 'done']);
  });

  it('ends a reply that runs past the deadline with a timeout message', async () => {
    const { send } = await setup(
      fakeAssistant(
        (_conversation, _callbacks, signal) =>
          new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
      ),
      { turnTimeoutMs: 50 },
    );
    const { events } = await send({ message: 'Hola' });
    expect(events).toEqual([expect.objectContaining({ type: 'error', code: 'timeout' })]);
  });

  it('reports a failure without a new token', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);
    assistant.runTurn.mockRejectedValueOnce(new Error('boom'));

    const { events } = await send({ message: 'Hola' });
    expect(events).toEqual([expect.objectContaining({ type: 'error', code: 'unavailable' })]);
  });
});

describe('GET /api/health', () => {
  it('answers ok', async () => {
    const { app } = await setup();
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    expect(response.json()).toEqual({ status: 'ok' });
  });
});
