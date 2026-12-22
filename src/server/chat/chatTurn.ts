import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import type { ChatErrorCode, ChatHistoryMessage, ChatStreamEvent } from '@/api/chatProtocol.ts';
import { BUSINESS } from '@/domain/business.ts';
import { log } from '@/server/log.ts';
import { runTurn, type MessageParam } from './assistant.ts';

/** A reply still running after this long is stopped, so it ends before the hosting's 60 s request limit. */
const TURN_TIMEOUT_MS = 25_000;

const WHATSAPP_HINT = `Si lo prefieres, escríbenos por WhatsApp (${BUSINESS.whatsapp.href}) o llámanos al ${BUSINESS.phone.display}.`;

/** What the visitor reads when the assistant can't answer. */
const MESSAGES = {
  refused: `Disculpa, no puedo ayudarte con eso. Con gusto te apoyo con nuestros servicios, horarios o para agendar una cita. 🐾`,
  busy: `En este momento tenemos muchas consultas. Intenta de nuevo en un momento. ${WHATSAPP_HINT}`,
  timeout: `Perdona, tardé demasiado en responder. ¿Me lo puedes preguntar de nuevo? ${WHATSAPP_HINT}`,
  unavailable: `Lo siento, tuve un problema para responderte. ${WHATSAPP_HINT}`,
} as const;

/**
 * The chat the browser sent, as Claude messages. A conversation must start with the visitor, so
 * replies before their first message (the start of a trimmed history) are left out.
 */
function toConversation(history: ChatHistoryMessage[], message: string): MessageParam[] {
  const firstUser = history.findIndex((entry) => entry.role === 'user');
  const earlier = firstUser === -1 ? [] : history.slice(firstUser);
  return [...earlier.map((entry) => ({ role: entry.role, content: entry.text })), { role: 'user', content: message }];
}

/**
 * Answers one visitor message, emitting the events of src/api/chatProtocol.ts as the reply streams:
 * the reply, a booking handoff, then `done`, or an `error` with a message for the visitor. Applies
 * the deadline. Never throws; stops quietly when `visitorSignal` aborts.
 */
export async function runChatTurn(
  request: { history: ChatHistoryMessage[]; message: string },
  emit: (event: ChatStreamEvent) => void,
  visitorSignal: AbortSignal,
) {
  const fail = (code: ChatErrorCode) => emit({ type: 'error', code, message: MESSAGES[code] });
  const deadline = AbortSignal.timeout(TURN_TIMEOUT_MS);

  try {
    const result = await runTurn(
      toConversation(request.history, request.message),
      {
        onText: (text) => emit({ type: 'delta', text }),
        onHandoff: (handoff) => emit({ type: 'handoff', handoff }),
      },
      AbortSignal.any([visitorSignal, deadline]),
    );
    log('info', 'chat turn finished', { status: result.status, usage: result.usage });

    if (result.status === 'refused') emit({ type: 'delta', text: MESSAGES.refused });
    emit({ type: 'done' });
  } catch (error) {
    if (visitorSignal.aborted) return;
    if (deadline.aborted) {
      log('warn', 'chat turn timed out', { timeoutMs: TURN_TIMEOUT_MS });
      fail('timeout');
      return;
    }
    const isBusy =
      error instanceof Anthropic.RateLimitError ||
      (error instanceof Anthropic.APIError && (error.status === 529 || error.status === 503));
    log('error', 'chat turn failed', { error: error instanceof Error ? error.message : String(error) });
    fail(isBusy ? 'busy' : 'unavailable');
  }
}
