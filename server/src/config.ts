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
  /** Set to true behind a reverse proxy, so rate limits use the visitor's IP. */
  TRUST_PROXY: booleanFromEnv.default(false),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(20),
  SESSION_TTL_MINUTES: z.coerce.number().int().positive().default(30),
  MAX_SESSIONS: z.coerce.number().int().positive().default(10_000),
  MAX_USER_TURNS: z.coerce.number().int().positive().default(40),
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
