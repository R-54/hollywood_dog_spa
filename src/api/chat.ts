import { CHAT_ENDPOINT, type ChatRequest, type ChatStreamEvent } from '../../shared/chatProtocol.ts';

export type { ChatErrorCode, ChatStreamEvent, Handoff } from '../../shared/chatProtocol.ts';

const CHAT_URL = `${import.meta.env.VITE_CHAT_API_URL ?? ''}${CHAT_ENDPOINT}`;

/** The chat server refused the request before streaming (validation, rate limit, busy session). */
export class ChatRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Chat request failed with status ${status}`);
    this.status = status;
  }
}

/** Parses one server-sent event block. Comment lines (heartbeats) and unknown blocks give null. */
function parseEvent(block: string): ChatStreamEvent | null {
  const data = block
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
    .join('\n');
  if (!data) return null;
  try {
    return JSON.parse(data) as ChatStreamEvent;
  } catch {
    return null;
  }
}

/**
 * Sends a message to the chat assistant and calls `onEvent` for each event of the streamed reply.
 * Resolves when the stream ends; rejects on network errors, `ChatRequestError`, or abort.
 */
export async function streamChat(
  request: ChatRequest,
  onEvent: (event: ChatStreamEvent) => void,
  signal: AbortSignal,
) {
  const response = await fetch(CHAT_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
    body: JSON.stringify(request),
    signal,
  });
  if (!response.ok || !response.body) throw new ChatRequestError(response.status);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value.replace(/\r\n/g, '\n');
    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const event = parseEvent(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
      if (event) onEvent(event);
      boundary = buffer.indexOf('\n\n');
    }
  }
}
