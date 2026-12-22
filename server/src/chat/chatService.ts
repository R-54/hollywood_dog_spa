import Anthropic from '@anthropic-ai/sdk';
import { BUSINESS } from '../../../shared/business.ts';
import type { ChatErrorCode, ChatHistoryMessage, ChatStreamEvent } from '../../../shared/chatProtocol.ts';
import type { Assistant, MessageParam } from '../assistant/assistant.ts';
import type { Logger } from '../lib/logger.ts';

const WHATSAPP_HINT = `Si lo prefieres, escríbenos por WhatsApp (${BUSINESS.whatsapp.href}) o llámanos al ${BUSINESS.phone.display}.`;

const MESSAGES = {
  refused: `Disculpa, no puedo ayudarte con eso. Con gusto te apoyo con nuestros servicios, horarios o para agendar una cita. 🐾`,
  busy: `En este momento tenemos muchas consultas. Intenta de nuevo en un momento. ${WHATSAPP_HINT}`,
  timeout: `Perdona, tardé demasiado en responder. ¿Me lo puedes preguntar de nuevo? ${WHATSAPP_HINT}`,
  unavailable: `Lo siento, tuve un problema para responderte. ${WHATSAPP_HINT}`,
} as const;

type Options = {
  assistant: Assistant;
  /** A reply still running after this long is stopped, so it ends before the hosting's request limit. */
  turnTimeoutMs: number;
};

/**
 * The chat the browser sent, as Claude messages. A conversation must start with the visitor, so
 * replies before their first message (the start of a trimmed history) are left out.
 */
function toConversation(history: ChatHistoryMessage[], message: string): MessageParam[] {
  const firstUser = history.findIndex((entry) => entry.role === 'user');
  const earlier = firstUser === -1 ? [] : history.slice(firstUser);
  return [
    ...earlier.map((entry) => ({ role: entry.role, content: entry.text })),
    { role: 'user', content: message },
  ];
}

/** Runs chat turns: the assistant, its limits, and the events the visitor receives. Stores nothing. */
export function createChatService({ assistant, turnTimeoutMs }: Options) {
  /** Answers the visitor's message, emitting events as the reply streams. Never throws. */
  async function runTurn(
    request: { history: ChatHistoryMessage[]; message: string },
    emit: (event: ChatStreamEvent) => void,
    visitorSignal: AbortSignal,
    log: Logger,
  ) {
    const fail = (code: ChatErrorCode, message: string) => emit({ type: 'error', code, message });
    const deadline = AbortSignal.timeout(turnTimeoutMs);
    const signal = AbortSignal.any([visitorSignal, deadline]);

    try {
      const result = await assistant.runTurn(
        toConversation(request.history, request.message),
        {
          onText: (delta) => emit({ type: 'delta', text: delta }),
          onHandoff: (handoff) => emit({ type: 'handoff', handoff }),
        },
        signal,
      );
      log.info({ status: result.status, usage: result.usage }, 'chat turn finished');

      if (result.status === 'refused') emit({ type: 'delta', text: MESSAGES.refused });
      emit({ type: 'done' });
    } catch (error) {
      if (visitorSignal.aborted) {
        log.debug('chat turn aborted by the visitor');
        return;
      }
      if (deadline.aborted) {
        log.warn({ turnTimeoutMs }, 'chat turn timed out');
        fail('timeout', MESSAGES.timeout);
        return;
      }
      const isBusy =
        error instanceof Anthropic.RateLimitError ||
        (error instanceof Anthropic.APIError && (error.status === 529 || error.status === 503));
      log.error({ err: error }, 'chat turn failed');
      fail(isBusy ? 'busy' : 'unavailable', isBusy ? MESSAGES.busy : MESSAGES.unavailable);
    }
  }

  return { runTurn };
}

export type ChatService = ReturnType<typeof createChatService>;
