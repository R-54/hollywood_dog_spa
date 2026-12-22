import type { FastifyReply } from 'fastify';
import type { ChatStreamEvent } from '../../../shared/chatProtocol.ts';

const HEARTBEAT_MS = 15_000;

/**
 * Turns the reply into a server-sent event stream. Fastify stops managing the response, so the
 * headers set so far (CORS, rate limit) are copied over. `signal` aborts when the visitor
 * disconnects before the stream ends.
 */
export function openEventStream(reply: FastifyReply) {
  reply.hijack();
  const response = reply.raw;
  const inherited = Object.entries(reply.getHeaders()).filter(
    (entry): entry is [string, string | number | string[]] => entry[1] !== undefined,
  );
  response.writeHead(200, {
    ...Object.fromEntries(inherited),
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    // Stops nginx-style proxies from buffering the stream.
    'x-accel-buffering': 'no',
  });

  const controller = new AbortController();
  // A comment line keeps idle connections open through proxies while Claude thinks.
  const heartbeat = setInterval(() => response.write(': ping\n\n'), HEARTBEAT_MS);
  response.on('close', () => {
    clearInterval(heartbeat);
    if (!response.writableEnded) controller.abort();
  });

  return {
    signal: controller.signal,
    send(event: ChatStreamEvent) {
      if (response.writableEnded || response.destroyed) return;
      response.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
    },
    end() {
      clearInterval(heartbeat);
      if (!response.writableEnded) response.end();
    },
  };
}
