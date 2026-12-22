import { useEffect, useRef, useState } from 'react';
import { BUSINESS } from '../../../utils/constants.ts';

export type ChatRole = 'user' | 'assistant';

export type ChatMessage = {
  id: number;
  role: ChatRole;
  text: string;
};

/** The longest message a visitor can send. */
export const MAX_MESSAGE_LENGTH = 500;

const GREETING: ChatMessage = {
  id: 0,
  role: 'assistant',
  text: `¡Hola! Soy el asistente de ${BUSINESS.name}. ¿En qué te puedo ayudar?`,
};

// TODO: replace with the reply from Claude once the chat backend exists.
const PLACEHOLDER_REPLY =
  'Gracias por tu mensaje. Muy pronto podré responderte aquí mismo. Mientras tanto, puedes agendar una cita o escribirnos por WhatsApp.';
const PLACEHOLDER_DELAY_MS = 900;

/**
 * Conversation state for the chat widget. The assistant isn't connected yet, so every
 * message gets the same placeholder reply after a short delay.
 */
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [isReplying, setIsReplying] = useState(false);
  const nextId = useRef(1);
  const replyTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(replyTimer.current), []);

  const addMessage = (role: ChatRole, text: string) => {
    const id = nextId.current++;
    setMessages((prev) => [...prev, { id, role, text }]);
  };

  /** Sends the visitor's message. Returns false when there is nothing to send. */
  const sendMessage = (rawText: string) => {
    const text = rawText.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text || isReplying) return false;

    addMessage('user', text);
    setIsReplying(true);
    replyTimer.current = window.setTimeout(() => {
      addMessage('assistant', PLACEHOLDER_REPLY);
      setIsReplying(false);
    }, PLACEHOLDER_DELAY_MS);
    return true;
  };

  return { messages, isReplying, sendMessage };
}
