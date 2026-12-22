import { randomUUID } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { BUSINESS } from '../../../shared/business.ts';
import type { ChatErrorCode, ChatStreamEvent } from '../../../shared/chatProtocol.ts';
import type { Assistant } from '../assistant/assistant.ts';
import type { Logger } from '../lib/logger.ts';
import type { Session } from '../sessions/session.ts';
import type { SessionTokens } from '../sessions/sessionTokens.ts';

const WHATSAPP_HINT = `Si lo prefieres, escríbenos por WhatsApp (${BUSINESS.whatsapp.href}) o llámanos al ${BUSINESS.phone.display}.`;

const MESSAGES = {
  refused: `Disculpa, no puedo ayudarte con eso. Con gusto te apoyo con nuestros servicios, horarios o para agendar una cita. 🐾`,
  sessionLimit: `Esta conversación ya es muy larga para el chat. Para seguir atendiéndote, escríbenos por WhatsApp (${BUSINESS.whatsapp.href}) y con gusto te ayudamos.`,
  busy: `En este momento tenemos muchas consultas. Intenta de nuevo en un momento. ${WHATSAPP_HINT}`,
  timeout: `Perdona, tardé demasiado en responder. ¿Me lo puedes preguntar de nuevo? ${WHATSAPP_HINT}`,
  unavailable: `Lo siento, tuve un problema para responderte. ${WHATSAPP_HINT}`,
} as const;

type Options = {
  tokens: SessionTokens;
  assistant: Assistant;
  maxUserTurns: number;
  /** A reply still running after this long is stopped, so it ends before the hosting's request limit. */
  turnTimeoutMs: number;
};

/** Runs conversations: sessions, limits, the assistant, and the events the visitor receives. */
export function createChatService({ tokens, assistant, maxUserTurns, turnTimeoutMs }: Options) {
  /** The session in the visitor's token, or a new one when there is none or it can't be opened. */
  function resumeSession(token: string | undefined, log: Logger): Session {
    const session = token ? tokens.open(token) : null;
    if (token && !session) log.info('session token invalid or expired: starting a new session');
    return session ?? { id: randomUUID(), messages: [], userTurns: 0 };
  }

  /**
   * Answers the visitor's message, emitting events as the reply streams. Never throws. A completed
   * reply ends with a `session` event carrying the updated conversation, then `done`.
   */
  async function runTurn(
    request: { sessionToken?: string; message: string },
    emit: (event: ChatStreamEvent) => void,
    visitorSignal: AbortSignal,
    log: Logger,
  ) {
    const session = resumeSession(request.sessionToken, log);
    const fail = (code: ChatErrorCode, message: string) => emit({ type: 'error', code, message });

    if (session.userTurns >= maxUserTurns) {
      fail('session_limit', MESSAGES.sessionLimit);
      return;
    }

    const deadline = AbortSignal.timeout(turnTimeoutMs);
    const signal = AbortSignal.any([visitorSignal, deadline]);
    const userMessage = { role: 'user' as const, content: request.message };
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
        // The exchange stays out of the history, so the visitor's current token remains valid.
        emit({ type: 'delta', text: MESSAGES.refused });
      } else {
        const updated: Session = {
          ...session,
          messages: [...session.messages, userMessage, ...result.messages],
          userTurns: session.userTurns + 1,
        };
        emit({ type: 'session', token: tokens.seal(updated) });
      }
      emit({ type: 'done' });
    } catch (error) {
      if (visitorSignal.aborted) {
        log.debug({ sessionId: session.id }, 'chat turn aborted by the visitor');
        return;
      }
      if (deadline.aborted) {
        log.warn({ sessionId: session.id, turnTimeoutMs }, 'chat turn timed out');
        fail('timeout', MESSAGES.timeout);
        return;
      }
      const isBusy =
        error instanceof Anthropic.RateLimitError ||
        (error instanceof Anthropic.APIError && (error.status === 529 || error.status === 503));
      log.error({ err: error, sessionId: session.id }, 'chat turn failed');
      fail(isBusy ? 'busy' : 'unavailable', isBusy ? MESSAGES.busy : MESSAGES.unavailable);
    }
  }

  return { runTurn };
}

export type ChatService = ReturnType<typeof createChatService>;
