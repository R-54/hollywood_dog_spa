import { z } from 'zod';

const booleanFromEnv = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

const ConfigSchema = z.object({
  // Credentials are read by the Anthropic SDK itself: ANTHROPIC_API_KEY, or a profile from `ant auth login`.
  CLAUDE_MODEL: z.string().min(1).default('claude-haiku-5-5'),
  CLAUDE_EFFORT: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).default('low'),
  CLAUDE_MAX_TOKENS: z.coerce.number().int().positive().default(16000),
  /** Server-side refusal fallbacks. Turn off on platforms that don't support them. */
  CLAUDE_FALLBACKS: booleanFromEnv.default(false),

  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  /** Comma-separated origins allowed to call the API, such as https://hollywooddogspa.mx. */
  ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean)),
  /**
   * Behind proxies, how to find the visitor's IP for rate limits: true, false, or the number of
   * proxy hops to trust. Amplify Hosting needs 4.
   */
  TRUST_PROXY: z
    .string()
    .regex(/^(true|false|\d+)$/, 'Use true, false or a number of proxy hops.')
    .default('false')
    .transform((value) => (value === 'true' ? true : value === 'false' ? false : Number(value))),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(20),
  /**
   * Encrypts the session tokens that carry each conversation (see sessions/sessionTokens.ts).
   * Required in production; when it's missing in development, a random one is used per run.
   */
  SESSION_SECRET: z.string().min(32, 'Use at least 32 random characters.').optional(),
  /** A conversation is forgotten this long after its last reply. */
  SESSION_TTL_MINUTES: z.coerce.number().int().positive().default(30),
  MAX_USER_TURNS: z.coerce.number().int().positive().default(40),
  /** A reply still running after this long is stopped. Keep it under the hosting's request time limit. */
  TURN_TIMEOUT_SECONDS: z.coerce.number().int().positive().default(25),
});

export type Config = z.infer<typeof ConfigSchema>;

/** Reads and validates the environment. Throws a readable error listing every bad variable. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = ConfigSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
