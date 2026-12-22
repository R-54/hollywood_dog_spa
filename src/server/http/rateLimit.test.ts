import { describe, expect, it } from 'vitest';
import { clientKey, createRateLimiter } from './rateLimit.ts';

describe('createRateLimiter', () => {
  it('allows the limit per minute and per key, then starts a new window', () => {
    let time = 0;
    const allow = createRateLimiter(2, () => time);
    expect([allow('a'), allow('a'), allow('a')]).toEqual([true, true, false]);
    expect(allow('b')).toBe(true);

    time = 60_000;
    expect(allow('a')).toBe(true);
  });
});

describe('clientKey', () => {
  const headers = (forwarded: string) => new Headers({ 'x-forwarded-for': forwarded });

  it('takes the address the trusted proxies saw, ignoring entries a visitor could fake', () => {
    expect(clientKey(headers('6.6.6.6, 203.0.113.7, 10.0.0.1, 10.0.0.2'), 3)).toBe('203.0.113.7');
    expect(clientKey(headers('203.0.113.7'), 1)).toBe('203.0.113.7');
  });

  it('uses the leftmost entry when there are fewer entries than proxies', () => {
    expect(clientKey(headers('203.0.113.7, 10.0.0.1'), 4)).toBe('203.0.113.7');
  });

  it('shares one key without trusted proxies', () => {
    expect(clientKey(headers('203.0.113.7'), 0)).toBe('direct');
    expect(clientKey(new Headers(), 2)).toBe('unknown');
  });
});
