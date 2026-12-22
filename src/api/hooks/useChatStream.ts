import { useEffect, useRef } from 'react';
import {
  MAX_HISTORY_MESSAGES,
  MAX_HISTORY_TEXT_LENGTH,
  type ChatHistoryMessage,
} from '../../../shared/chatProtocol.ts';
import { streamChat, type ChatStreamEvent } from '../chat.ts';

/** True for the error a fetch throws when its request is aborted. */
export const isAbortError = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/**
 * Sends messages to the chat assistant. The server keeps no conversations, so this remembers each
 * completed exchange (the visitor's message and the reply) and sends the most recent ones with the
 * next message. A failed or cancelled exchange is left out. A new message, or unmounting, cancels
 * the reply still streaming.
 */
export function useChatStream() {
  const history = useRef<ChatHistoryMessage[]>([]);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const send = async (message: string, onEvent: (event: ChatStreamEvent) => void) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;

    let reply = '';
    await streamChat(
      { history: history.current.slice(-MAX_HISTORY_MESSAGES), message },
      (event) => {
        if (event.type === 'delta') reply += event.text;
        if (event.type === 'done' && reply.trim()) {
          const exchange: ChatHistoryMessage[] = [
            { role: 'user', text: message },
            { role: 'assistant', text: reply.trim().slice(0, MAX_HISTORY_TEXT_LENGTH) },
          ];
          history.current = [...history.current, ...exchange].slice(-MAX_HISTORY_MESSAGES);
        }
        onEvent(event);
      },
      current.signal,
    );
  };

  return { send };
}
