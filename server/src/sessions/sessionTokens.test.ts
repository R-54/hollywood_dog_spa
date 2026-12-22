import { describe, expect, it } from 'vitest';
import type { Session } from './session.ts';
import { createSessionTokens } from './sessionTokens.ts';

const SECRET = 'test-secret-with-at-least-32-characters!';
const start = new Date('2026-12-22T15:00:00Z').getTime();

function setup(secret = SECRET) {
  let now = start;
  const tokens = createSessionTokens({ secret, ttlMs: 30 * 60_000, clock: { now: () => new Date(now) } });
  return { tokens, advance: (ms: number) => (now += ms) };
}

const session: Session = {
  id: 'f2b9c1d4-0000-4000-8000-000000000000',
  messages: [
    { role: 'user', content: '¿Abren el 25?' },
    { role: 'assistant', content: [{ type: 'thinking', thinking: '', signature: 'sig' }, { type: 'text', text: 'Ese día cerramos.' }] },
  ],
  userTurns: 1,
};

describe('session tokens', () => {
  it('open what they seal', () => {
    const { tokens } = setup();
    expect(tokens.open(tokens.seal(session))).toEqual(session);
  });

  it('are URL-safe and different each time', () => {
    const { tokens } = setup();
    const first = tokens.seal(session);
    expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(tokens.seal(session)).not.toBe(first);
  });

  it('refuse a changed token', () => {
    const { tokens } = setup();
    const bytes = Buffer.from(tokens.seal(session), 'base64url');
    bytes[bytes.length - 1]! ^= 1;
    expect(tokens.open(bytes.toString('base64url'))).toBeNull();
  });

  it('refuse a token sealed with another secret', () => {
    const token = setup('another-secret-with-at-least-32-characters').tokens.seal(session);
    expect(setup().tokens.open(token)).toBeNull();
  });

  it('expire after the TTL', () => {
    const { tokens, advance } = setup();
    const token = tokens.seal(session);
    advance(29 * 60_000);
    expect(tokens.open(token)).not.toBeNull();
    advance(2 * 60_000);
    expect(tokens.open(token)).toBeNull();
  });

  it.each(['', 'garbage', 'AQ', '%%%'])('refuse malformed input %j', (token) => {
    expect(setup().tokens.open(token)).toBeNull();
  });

  it('stay compact for a long conversation', () => {
    const { tokens } = setup();
    const long: Session = {
      ...session,
      messages: Array.from({ length: 80 }, (_, i) => ({
        role: i % 2 ? ('assistant' as const) : ('user' as const),
        content: `Mensaje ${i}: quiero agendar una cita para mi perrito el sábado a las diez de la mañana.`,
      })),
      userTurns: 40,
    };
    expect(tokens.seal(long).length).toBeLessThan(10_000);
  });
});
