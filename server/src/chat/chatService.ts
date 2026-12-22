import { randomUUID } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { BUSINESS } from '../../../shared/business.ts';
import type { ChatErrorCode, ChatStreamEvent } from '../../../shared/chatProtocol.ts';
import type { Logger } from '../lib/logger.ts';
import type { Session, SessionStore } from '../sessions/sessionStore.ts';
import type { Assistant } from '../assistant/assistant.ts';

/** Another message from the same session is still being answered. */
export class SessionBusyError extends Error {}

const WHATSAPP_HINT = `Si lo prefieres, escríbenos por WhatsApp (${BUSINESS.whatsapp.href}) o llámanos al ${BUSINESS.phone.display}.`;

const MESSAGES = {
  refused: `Disculpa, no puedo ayudarte con eso. Con gusto te apoyo con nuestros servicios, horarios o para agendar una cita. 🐾`,
  sessionLimit: `Esta conversación ya es muy larga para el chat. Para seguir atendiéndote, escríbenos por WhatsApp (${BUSINESS.whatsapp.href}) y con gusto te ayudamos.`,
  busy: `En este momento tenemos muchas consultas. Intenta de nuevo en un momento. ${WHATSAPP_HINT}`,
  unavailable: `Lo siento, tuve un problema para responderte. ${WHATSAPP_HINT}`,
} as const;

/** A message accepted for answering: holds its session until `release()`. */
export type Turn = {
  session: Session;
  /** True when this message started a new session (no id, or the old one expired). */
  isNewSession: boolean;
  release: () => void;
};

type Options = {
  store: SessionStore;
  assistant: Assistant;
  maxUserTurns: number;
};

/** Runs conversations: sessions, limits, the assistant, and the events the visitor receives. */
export function createChatService({ store, assistant, maxUserTurns }: Options) {
  // Sessions with a message being answered. Per process, like the in-memory store.
  const busy = new Set<string>();

  /**
   * Claims the session for one message, before any response is sent, so a concurrent message
   * can be refused with 409. Throws `SessionBusyError`.
   */
  async function beginTurn(sessionId: string | undefined): Promise<Turn> {
    const existing = sessionId ? await store.get(sessionId) : undefined;
    const session: Session = existing ?? { id: randomUUID(), messages: [], userTurns: 0 };
    if (busy.has(session.id)) throw new SessionBusyError();
    busy.add(session.id);
    return { session, isNewSession: !existing, release: () => busy.delete(session.id) };
  }

  /** Answers the visitor's message, emitting events as the reply streams. Never throws. */
  async function runTurn(turn: Turn, text: string, emit: (event: ChatStreamEvent) => void, signal: AbortSignal, log: Logger) {
    const { session } = turn;
    const fail = (code: ChatErrorCode, message: string) => emit({ type: 'error', code, message });
    if (turn.isNewSession) emit({ type: 'session', sessionId: session.id });

    if (session.userTurns >= maxUserTurns) {
      fail('session_limit', MESSAGES.sessionLimit);
      return;
    }

    const userMessage = { role: 'user' as const, content: text };
    try {
      const result = await assistant.runTurn(
        [...session.messages, userMessage],
        {
          onText: (delta) => emit({ type: 'delta', text: delta }),
          onHandoff: (handoff) => emit({ type: 'handoff', handoff }),
        },
        signal,
      );
      log.info({ sessionId: session.id, status: result.status, usage: result.usage }, 'chat turn finished');

      if (result.status === 'refused') {
        // The exchange stays out of the history, so the conversation carries on without it.
        await store.save(session);
        emit({ type: 'delta', text: MESSAGES.refused });
      } else {
        await store.save({
          ...session,
          messages: [...session.messages, userMessage, ...result.messages],
          userTurns: session.userTurns + 1,
        });
      }
      emit({ type: 'done' });
    } catch (error) {
      if (signal.aborted) {
        log.debug({ sessionId: session.id }, 'chat turn aborted by the visitor');
        return;
      }
      const isBusy =
        error instanceof Anthropic.RateLimitError ||
        (error instanceof Anthropic.APIError && (error.status === 529 || error.status === 503));
      log.error({ err: error, sessionId: session.id }, 'chat turn failed');
      fail(isBusy ? 'busy' : 'unavailable', isBusy ? MESSAGES.busy : MESSAGES.unavailable);
    }
  }

  return { beginTurn, runTurn };
}

export type ChatService = ReturnType<typeof createChatService>;
