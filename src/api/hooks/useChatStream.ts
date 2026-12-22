import { useEffect, useRef } from 'react';
import { streamChat, type ChatStreamEvent } from '../chat.ts';

/** True for the error a fetch throws when its request is aborted. */
export const isAbortError = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/**
 * Sends messages to the chat assistant, keeping the conversation's session id between messages.
 * A new message, or unmounting, cancels the reply still streaming.
 */
export function useChatStream() {
  const sessionId = useRef<string | undefined>(undefined);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const send = async (message: string, onEvent: (event: ChatStreamEvent) => void) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;

    await streamChat(
      { sessionId: sessionId.current, message },
      (event) => {
        if (event.type === 'session') sessionId.current = event.sessionId;
        onEvent(event);
      },
      current.signal,
    );
  };

  return { send };
}
