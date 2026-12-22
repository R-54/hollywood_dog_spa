import { randomBytes } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { buildApp } from './app.ts';
import { createClaudeAssistant } from './assistant/claudeAssistant.ts';
import { createChatService } from './chat/chatService.ts';
import { loadConfig } from './config.ts';
import { systemClock } from './lib/clock.ts';
import { createSessionTokens } from './sessions/sessionTokens.ts';

const config = loadConfig();
const isProduction = process.env.NODE_ENV === 'production';
if (!config.SESSION_SECRET && isProduction) {
  throw new Error('SESSION_SECRET is required in production: set it to at least 32 random characters.');
}

const tokens = createSessionTokens({
  // Without a configured secret (development only), tokens stop opening when the server restarts.
  secret: config.SESSION_SECRET ?? randomBytes(32).toString('hex'),
  ttlMs: config.SESSION_TTL_MINUTES * 60_000,
  clock: systemClock,
});
// Credentials come from ANTHROPIC_API_KEY or an `ant auth login` profile.
const client = new Anthropic({ timeout: config.TURN_TIMEOUT_SECONDS * 1000 });
const assistant = createClaudeAssistant({ client, config, clock: systemClock });
const chatService = createChatService({
  tokens,
  assistant,
  maxUserTurns: config.MAX_USER_TURNS,
  turnTimeoutMs: config.TURN_TIMEOUT_SECONDS * 1000,
});
const app = await buildApp({ config, chatService });
if (!config.SESSION_SECRET) app.log.warn('SESSION_SECRET is not set: using a random one until the server restarts');

let shuttingDown = false;
async function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  app.log.info({ signal }, 'shutting down');
  try {
    await app.close();
    process.exit(0);
  } catch (error) {
    app.log.error({ err: error }, 'error during shutdown');
    process.exit(1);
  }
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

try {
  // On Amplify Hosting the launcher sets HOST and PORT before loading this file.
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error({ err: error }, 'failed to start');
  process.exit(1);
}
