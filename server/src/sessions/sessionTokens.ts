import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';
import { z } from 'zod';
import type { Clock } from '../lib/clock.ts';
import type { Session } from './session.ts';

/**
 * Sessions travel with the browser instead of living on the server: after each reply the server
 * seals the conversation into a token, and the browser sends it back with the next message. Any
 * server instance can open it, which suits serverless hosting where instances come and go.
 *
 * Tokens are compressed, then encrypted and authenticated with AES-256-GCM, so the visitor can't
 * read the conversation or change it (a changed token fails to open). They expire `ttlMs` after
 * the reply that sealed them.
 */
export type SessionTokens = {
  seal(session: Session): string;
  /** The session in a token, or null when it is malformed, tampered with, sealed with another secret or expired. */
  open(token: string): Session | null;
};

const VERSION = 1;
const IV_BYTES = 12;
const TAG_BYTES = 16;
/** Binds the ciphertext to this purpose and format version. */
const ASSOCIATED_DATA = Buffer.from(`hollywood-dog-spa/session/v${VERSION}`);

const PayloadSchema = z.object({
  id: z.string(),
  messages: z.array(z.unknown()),
  userTurns: z.number().int().nonnegative(),
  sealedAt: z.number(),
});

type Options = {
  /** At least 32 characters of random text, kept in the hosting's secret store. */
  secret: string;
  ttlMs: number;
  clock: Clock;
};

export function createSessionTokens({ secret, ttlMs, clock }: Options): SessionTokens {
  const key = Buffer.from(hkdfSync('sha256', secret, 'hollywood-dog-spa', 'session-token-key', 32));

  return {
    seal(session) {
      const payload = { ...session, sealedAt: clock.now().getTime() };
      const plaintext = brotliCompressSync(Buffer.from(JSON.stringify(payload)));
      const iv = randomBytes(IV_BYTES);
      const cipher = createCipheriv('aes-256-gcm', key, iv);
      cipher.setAAD(ASSOCIATED_DATA);
      const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
      return Buffer.concat([Buffer.from([VERSION]), iv, cipher.getAuthTag(), ciphertext]).toString('base64url');
    },

    open(token) {
      try {
        const bytes = Buffer.from(token, 'base64url');
        if (bytes.length <= 1 + IV_BYTES + TAG_BYTES || bytes[0] !== VERSION) return null;

        const iv = bytes.subarray(1, 1 + IV_BYTES);
        const tag = bytes.subarray(1 + IV_BYTES, 1 + IV_BYTES + TAG_BYTES);
        const decipher = createDecipheriv('aes-256-gcm', key, iv);
        decipher.setAAD(ASSOCIATED_DATA);
        decipher.setAuthTag(tag);
        const plaintext = Buffer.concat([decipher.update(bytes.subarray(1 + IV_BYTES + TAG_BYTES)), decipher.final()]);

        const payload = PayloadSchema.parse(JSON.parse(brotliDecompressSync(plaintext).toString()));
        if (clock.now().getTime() - payload.sealedAt > ttlMs) return null;
        return { id: payload.id, messages: payload.messages as Session['messages'], userTurns: payload.userTurns };
      } catch {
        // Authentication failure, bad base64, bad compression or bad JSON: all mean "not a valid token".
        return null;
      }
    },
  };
}
