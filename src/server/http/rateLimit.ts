import 'server-only';

const WINDOW_MS = 60_000;
/** Above this many tracked visitors, expired windows are swept out before adding another. */
const SWEEP_AT = 10_000;

/**
 * The visitor's IP, for rate limits. Behind proxies, each one appends the address it got the request
 * from to `x-forwarded-for`, so the visitor's address is `hops` entries from the right, where `hops`
 * counts the proxies in front of this server (the hosting's own included). Entries further left
 * could be made up by the visitor. With no proxy to trust (local development), every request shares
 * one key, as Next.js doesn't expose the socket's address.
 */
export function clientKey(headers: Headers, hops: number): string {
  if (hops <= 0) return 'direct';
  const forwarded = (headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return forwarded[Math.max(0, forwarded.length - hops)] ?? 'unknown';
}

/**
 * A fixed-window limit of `limit` requests per minute per key. It lives in this server instance's
 * memory, so with several instances running a visitor can get up to `limit` per instance: a guard
 * against one visitor running up the bill, not an exact quota.
 */
export function createRateLimiter(limit: number, now: () => number = Date.now) {
  const windows = new Map<string, { start: number; count: number }>();

  /** Counts a request. False when the key is over its limit for the current minute. */
  return function allow(key: string): boolean {
    const time = now();
    const current = windows.get(key);
    if (current && time - current.start < WINDOW_MS) {
      current.count += 1;
      return current.count <= limit;
    }

    if (windows.size >= SWEEP_AT) {
      for (const [entryKey, entry] of windows) {
        if (time - entry.start >= WINDOW_MS) windows.delete(entryKey);
      }
    }
    windows.set(key, { start: time, count: 1 });
    return true;
  };
}
