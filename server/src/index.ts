import Anthropic from '@anthropic-ai/sdk';
import { buildApp } from './app.ts';
import { createClaudeAssistant } from './assistant/claudeAssistant.ts';
import { createChatService } from './chat/chatService.ts';
import { loadConfig } from './config.ts';
import { systemClock } from './lib/clock.ts';
import { createMemorySessionStore } from './sessions/memorySessionStore.ts';

const config = loadConfig();

const store = createMemorySessionStore({
  ttlMs: config.SESSION_TTL_MINUTES * 60_000,
  maxSessions: config.MAX_SESSIONS,
  clock: systemClock,
});
// Credentials come from ANTHROPIC_API_KEY or an `ant auth login` profile.
const client = new Anthropic({ timeout: 60_000 });
const assistant = createClaudeAssistant({ client, config, clock: systemClock });
const chatService = createChatService({ store, assistant, maxUserTurns: config.MAX_USER_TURNS });
const app = await buildApp({ config, chatService });

let shuttingDown = false;
async function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  app.log.info({ signal }, 'shutting down');
  try {
    await app.close();
    await store.close();
    process.exit(0);
  } catch (error) {
    app.log.error({ err: error }, 'error during shutdown');
    process.exit(1);
  }
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error({ err: error }, 'failed to start');
  process.exit(1);
}
