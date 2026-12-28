import { useState } from 'react';
import { MAX_MESSAGE_LENGTH } from '@/api/chatProtocol.ts';
import { useAppointmentRecorder } from '@/api/hooks/useAppointmentRecorder.ts';
import { isAbortError, useChatStream } from '@/api/hooks/useChatStream.ts';
import { BUSINESS } from '@/domain/business.ts';

export { MAX_MESSAGE_LENGTH };

export type ChatRole = 'user' | 'assistant';

/**
 * A link shown as a button under a message, such as the one that sends a booking on WhatsApp.
 * `onClick` runs as the link opens, without stopping it.
 */
export type ChatAction = { label: string; href: string; onClick?: () => void };

export type ChatMessage = {
  id: number;
  role: ChatRole;
  text: string;
  action?: ChatAction;
};

const GREETING: ChatMessage = {
  id: 0,
  role: 'assistant',
  text: `¡Hola! Soy el asistente de ${BUSINESS.name}. Puedo contarte sobre nuestros servicios y horarios, o ayudarte a agendar una cita. ¿En qué te ayudo?`,
};

const WHATSAPP_ACTION: ChatAction = { label: 'Escribir por WhatsApp', href: BUSINESS.whatsapp.href };
const CONNECTION_ERROR = 'Lo siento, no pude conectarme en este momento. Inténtalo de nuevo o escríbenos por WhatsApp.';

/** Conversation state for the chat widget. Replies stream from the assistant as they're written. */
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [isReplying, setIsReplying] = useState(false);
  const [nextId, setNextId] = useState(1);
  const chatStream = useChatStream();
  const { record } = useAppointmentRecorder();

  /** Sends the visitor's message. Returns false when there is nothing to send. */
  const sendMessage = (rawText: string) => {
    const text = rawText.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text || isReplying) return false;

    // Ids for this exchange: the visitor's message, the reply, and an error notice if needed.
    const userId = nextId;
    const replyId = nextId + 1;
    const errorId = nextId + 2;
    setNextId(nextId + 3);

    setMessages((prev) => [...prev, { id: userId, role: 'user', text }]);
    setIsReplying(true);

    /** Updates the reply, adding it on its first update. */
    const updateReply = (update: (message: ChatMessage) => ChatMessage) =>
      setMessages((prev) =>
        prev.some((message) => message.id === replyId)
          ? prev.map((message) => (message.id === replyId ? update(message) : message))
          : [...prev, update({ id: replyId, role: 'assistant', text: '' })],
      );
    const showError = (errorText: string) =>
      setMessages((prev) => [...prev, { id: errorId, role: 'assistant', text: errorText, action: WHATSAPP_ACTION }]);

    chatStream
      .send(text, (event) => {
        switch (event.type) {
          case 'delta':
            updateReply((message) => ({ ...message, text: message.text + event.text }));
            break;
          case 'handoff': {
            // One key per booking: every click on its button records it once.
            const requestId = crypto.randomUUID();
            const request = { ...event.handoff.request, source: 'chat' as const };
            updateReply((message) => ({
              ...message,
              action: {
                label: 'Enviar por WhatsApp',
                href: event.handoff.whatsappUrl,
                onClick: () => record(requestId, request),
              },
            }));
            break;
          }
          case 'error':
            showError(event.message);
            break;
        }
      })
      .catch((error: unknown) => {
        if (!isAbortError(error)) showError(CONNECTION_ERROR);
      })
      .finally(() => setIsReplying(false));

    return true;
  };

  return { messages, isReplying, sendMessage };
}
