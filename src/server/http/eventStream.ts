import 'server-only';

/** A comment line this often keeps the connection open through proxies while the server works. */
const HEARTBEAT_MS = 15_000;

/**
 * A server-sent events response. `run` writes events with `send` and gets a signal that aborts
 * when the visitor disconnects; the stream ends when `run` settles. Each event is an object with a
 * `type`, sent as the SSE `event` field, and its JSON as `data`.
 */
export function eventStreamResponse<Event extends { type: string }>(
  requestSignal: AbortSignal,
  run: (send: (event: Event) => void, signal: AbortSignal) => Promise<void>,
): Response {
  // Aborts when the visitor disconnects, whichever way the runtime reports it.
  const visitor = new AbortController();
  requestSignal.addEventListener('abort', () => visitor.abort(), { once: true });
  const encoder = new TextEncoder();
  // Set once the response stream is cancelled, after which it takes no more writes.
  let cancelled = false;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (chunk: string) => {
        if (!cancelled) controller.enqueue(encoder.encode(chunk));
      };
      const heartbeat = setInterval(() => write(': ping\n\n'), HEARTBEAT_MS);
      try {
        await run((event) => write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`), visitor.signal);
      } finally {
        clearInterval(heartbeat);
        if (!cancelled) controller.close();
      }
    },
    cancel() {
      cancelled = true;
      visitor.abort();
    },
  });

  return new Response(body, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      // Stops nginx-style proxies from buffering the stream.
      'x-accel-buffering': 'no',
    },
  });
}
