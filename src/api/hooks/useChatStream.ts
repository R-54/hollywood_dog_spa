import { useEffect, useRef } from 'react';
import { streamChat, type ChatStreamEvent } from '../chat.ts';

/** True for the error a fetch throws when its request is aborted. */
export const isAbortError = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/**
 * Sends messages to the chat assistant. The server returns the conversation as an encrypted token
 * after each reply; this keeps the latest one and sends it with the next message. A new message,
 * or unmounting, cancels the reply still streaming.
 */
export function useChatStream() {
  const sessionToken = useRef<string | undefined>(undefined);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const send = async (message: string, onEvent: (event: ChatStreamEvent) => void) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;

    await streamChat(
      { sessionToken: sessionToken.current, message },
      (event) => {
        if (event.type === 'session') sessionToken.current = event.token;
        onEvent(event);
      },
      current.signal,
    );
  };

  return { send };
}
