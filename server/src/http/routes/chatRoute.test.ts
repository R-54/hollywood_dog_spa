import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatStreamEvent } from '../../../../shared/chatProtocol.ts';
import { buildApp } from '../../app.ts';
import type { Assistant, TurnResult } from '../../assistant/assistant.ts';
import { createChatService } from '../../chat/chatService.ts';
import { createMemorySessionStore } from '../../sessions/memorySessionStore.ts';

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

async function setup(assistant: Assistant = fakeAssistant(), { maxUserTurns = 40 } = {}) {
  const store = createMemorySessionStore({ ttlMs: 30 * 60_000, maxSessions: 100, clock });
  const chatService = createChatService({ store, assistant, maxUserTurns });
  const app = await buildApp({
    config: { ALLOWED_ORIGINS: ['http://localhost:5173'], TRUST_PROXY: false, LOG_LEVEL: 'silent', RATE_LIMIT_PER_MINUTE: 100 },
    chatService,
  });
  apps.push(app);
  const send = (body: unknown) => app.inject({ method: 'POST', url: '/api/chat', payload: body as object });
  return { app, send };
}

const parseEvents = (body: string): ChatStreamEvent[] =>
  body
    .split('\n\n')
    .map((block) => block.split('\n').find((line) => line.startsWith('data: ')))
    .filter((line): line is string => line !== undefined)
    .map((line) => JSON.parse(line.slice(6)));

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  now = new Date('2026-12-22T15:00:00Z');
});

describe('POST /api/chat', () => {
  it('streams the reply and keeps the conversation in the session', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);

    const first = await send({ message: 'Hola' });
    expect(first.statusCode).toBe(200);
    expect(first.headers['content-type']).toContain('text/event-stream');
    const events = parseEvents(first.body);
    expect(events.map((event) => event.type)).toEqual(['session', 'delta', 'delta', 'done']);
    const sessionId = (events[0] as { sessionId: string }).sessionId;

    const second = await send({ sessionId, message: '¿Qué servicios tienen?' });
    expect(parseEvents(second.body).map((event) => event.type)).toEqual(['delta', 'delta', 'done']);
    expect(assistant.runTurn.mock.calls[1]![0]).toEqual([
      { role: 'user', content: 'Hola' },
      { role: 'assistant', content: 'Hola mundo' },
      { role: 'user', content: '¿Qué servicios tienen?' },
    ]);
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
    const events = parseEvents((await send({ message: 'Sí, son correctos' })).body);
    expect(events).toContainEqual({ type: 'handoff', handoff });
  });

  it.each([
    ['an empty message', { message: '   ' }],
    ['a message that is too long', { message: 'a'.repeat(501) }],
    ['a session id that is not a UUID', { sessionId: 'abc', message: 'Hola' }],
    ['an unknown field', { message: 'Hola', history: [] }],
  ])('rejects %s', async (_case, body) => {
    const { send } = await setup();
    expect((await send(body)).statusCode).toBe(400);
  });

  it('refuses a second message while the first is being answered', async () => {
    let finish = () => {};
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);
    const sessionId = (parseEvents((await send({ message: 'Hola' })).body)[0] as { sessionId: string }).sessionId;

    const started = new Promise<void>((resolve) => {
      assistant.runTurn.mockImplementationOnce(async () => {
        resolve();
        await new Promise<void>((release) => (finish = release));
        return { status: 'completed', messages: [{ role: 'assistant', content: 'ok' }], usage: USAGE };
      });
    });
    const slow = send({ sessionId, message: 'Primero' });
    await started;

    expect((await send({ sessionId, message: 'Segundo' })).statusCode).toBe(409);
    finish();
    expect((await slow).statusCode).toBe(200);
  });

  it('starts a new session when the old one expired', async () => {
    const { send } = await setup();
    const oldId = (parseEvents((await send({ message: 'Hola' })).body)[0] as { sessionId: string }).sessionId;

    now = new Date(now.getTime() + 31 * 60_000);
    const [first] = parseEvents((await send({ sessionId: oldId, message: 'Hola otra vez' })).body);
    expect(first).toMatchObject({ type: 'session' });
    expect((first as { sessionId: string }).sessionId).not.toBe(oldId);
  });

  it('stops answering after the per-session limit', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant, { maxUserTurns: 1 });
    const sessionId = (parseEvents((await send({ message: 'Hola' })).body)[0] as { sessionId: string }).sessionId;

    const events = parseEvents((await send({ sessionId, message: 'Otra pregunta' })).body);
    expect(events).toEqual([expect.objectContaining({ type: 'error', code: 'session_limit' })]);
    expect(assistant.runTurn).toHaveBeenCalledOnce();
  });

  it('answers a refusal politely and leaves it out of the history', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);
    assistant.runTurn.mockResolvedValueOnce({ status: 'refused', usage: USAGE });

    const events = parseEvents((await send({ message: 'Algo fuera de lugar' })).body);
    expect(events.map((event) => event.type)).toEqual(['session', 'delta', 'done']);
    const sessionId = (events[0] as { sessionId: string }).sessionId;

    await send({ sessionId, message: 'Hola' });
    expect(assistant.runTurn.mock.calls[1]![0]).toEqual([{ role: 'user', content: 'Hola' }]);
  });

  it('reports a failure without keeping the message', async () => {
    const assistant = fakeAssistant();
    const { send } = await setup(assistant);
    assistant.runTurn.mockRejectedValueOnce(new Error('boom'));

    const events = parseEvents((await send({ message: 'Hola' })).body);
    expect(events.at(-1)).toMatchObject({ type: 'error', code: 'unavailable' });
  });
});

describe('GET /api/health', () => {
  it('answers ok', async () => {
    const { app } = await setup();
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    expect(response.json()).toEqual({ status: 'ok' });
  });
});
