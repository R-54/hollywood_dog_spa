import type { Clock } from '../lib/clock.ts';
import type { Session, SessionStore } from './sessionStore.ts';

type Options = {
  /** A session is forgotten after this long without a message. */
  ttlMs: number;
  /** The oldest sessions are dropped beyond this many, to bound memory. */
  maxSessions: number;
  clock: Clock;
  sweepIntervalMs?: number;
};

type Entry = { session: Session; expiresAt: number };

/** Sessions kept in this process's memory, forgotten after a period of inactivity. */
export function createMemorySessionStore({ ttlMs, maxSessions, clock, sweepIntervalMs = 60_000 }: Options): SessionStore {
  // A Map keeps insertion order. Saving re-inserts, so the first entry is always the least recently used.
  const entries = new Map<string, Entry>();

  const isExpired = (entry: Entry) => entry.expiresAt <= clock.now().getTime();

  const sweep = () => {
    for (const [id, entry] of entries) {
      if (isExpired(entry)) entries.delete(id);
    }
  };
  const timer = setInterval(sweep, sweepIntervalMs);
  timer.unref();

  return {
    async get(id) {
      const entry = entries.get(id);
      if (!entry) return undefined;
      if (isExpired(entry)) {
        entries.delete(id);
        return undefined;
      }
      return structuredClone(entry.session);
    },

    async save(session) {
      entries.delete(session.id);
      entries.set(session.id, { session: structuredClone(session), expiresAt: clock.now().getTime() + ttlMs });
      while (entries.size > maxSessions) {
        const oldest = entries.keys().next().value;
        if (oldest === undefined) break;
        entries.delete(oldest);
      }
    },

    async delete(id) {
      entries.delete(id);
    },

    async close() {
      clearInterval(timer);
      entries.clear();
    },
  };
}
