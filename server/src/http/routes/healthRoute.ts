import type { FastifyPluginAsync } from 'fastify';

/** `GET /api/health`: for uptime checks and load balancers. */
export const healthRoute: FastifyPluginAsync = async (app) => {
  app.get('/api/health', { config: { rateLimit: false } }, async () => ({ status: 'ok' }));
};
