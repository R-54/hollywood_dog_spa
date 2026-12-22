import type { FastifyBaseLogger } from 'fastify';

/** The part of Fastify's (pino) logger the app uses, so services don't depend on Fastify. */
export type Logger = Pick<FastifyBaseLogger, 'debug' | 'info' | 'warn' | 'error'>;
