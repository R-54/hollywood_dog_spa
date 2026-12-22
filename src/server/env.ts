import 'server-only';
import { z } from 'zod';

/**
 * The server's settings, read and validated once from the environment. All are optional. Claude
 * credentials aren't here: the Anthropic SDK reads ANTHROPIC_API_KEY, or an `ant auth login` profile,
 * itself. See .env.example.
 */
const EnvSchema = z.object({
  CLAUDE_MODEL: z.string().min(1).default('claude-haiku-5-5'),
  /** How hard the model thinks. "low" keeps chat replies quick. */
  CLAUDE_EFFORT: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).default('low'),
  /** Proxies in front of the server, to find each visitor's IP for rate limits. Amplify Hosting needs 4. */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
});

export type Env = z.infer<typeof EnvSchema>;

function loadEnv(): Env {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  return result.data;
}

export const env = loadEnv();
