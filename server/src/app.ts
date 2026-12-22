import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import type { ChatService } from './chat/chatService.ts';
import type { Config } from './config.ts';
import { chatRoute } from './http/routes/chatRoute.ts';
import { healthRoute } from './http/routes/healthRoute.ts';

type Dependencies = {
  config: Pick<Config, 'ALLOWED_ORIGINS' | 'TRUST_PROXY' | 'LOG_LEVEL' | 'RATE_LIMIT_PER_MINUTE'>;
  chatService: ChatService;
};

/** Trusts the nearest `hops` proxies, as a number does in Fastify's runtime (its types only take the function form). */
const trustProxyHops = (hops: number) => (_address: string, hop: number) => hop < hops;

/** Builds the HTTP app from its dependencies, without listening, so tests can drive it with `inject`. */
export async function buildApp({ config, chatService }: Dependencies) {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      // Requests carry visitors' messages: log only the method and path.
      serializers: {
        req: (request) => ({ method: request.method, url: request.url }),
      },
    },
    trustProxy: typeof config.TRUST_PROXY === 'number' ? trustProxyHops(config.TRUST_PROXY) : config.TRUST_PROXY,
    // A request carries the session token, which grows with the conversation.
    bodyLimit: 2 * 1024 * 1024,
  });

  await app.register(cors, { origin: config.ALLOWED_ORIGINS, methods: ['GET', 'POST'] });
  await app.register(rateLimit, { global: false });
  await app.register(healthRoute);
  await app.register(chatRoute, { chatService, rateLimitPerMinute: config.RATE_LIMIT_PER_MINUTE });

  return app;
}
