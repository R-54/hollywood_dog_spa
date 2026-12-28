/**
 * The contract between the chat widget and the chat API (src/app/api/chat/): `POST /api/chat` takes a
 * `ChatRequest` and answers with a stream of server-sent events, one `ChatStreamEvent` each
 * (the SSE `event` field is its `type`, and `data` the JSON of the whole event).
 */

import type { AppointmentRequest } from './appointmentsProtocol.ts';

export const CHAT_ENDPOINT = '/api/chat';

/** The longest message a visitor can send. */
export const MAX_MESSAGE_LENGTH = 500;

/** How many earlier messages the browser sends with each new one: the most recent ones. */
export const MAX_HISTORY_MESSAGES = 20;

/** The longest earlier message the server accepts. Replies can be longer than visitors' messages. */
export const MAX_HISTORY_TEXT_LENGTH = 4000;

/** One earlier message of the chat, as the visitor saw it. */
export type ChatHistoryMessage = { role: 'user' | 'assistant'; text: string };

export type ChatRequest = {
  /**
   * The chat so far, oldest first, at most `MAX_HISTORY_MESSAGES`. The server doesn't keep
   * conversations: the browser sends them. Omit or leave empty on the first message.
   */
  history?: ChatHistoryMessage[];
  message: string;
};

/**
 * A booking ready to send: the visitor opens `whatsappUrl` to send it to the salon, and the page
 * records `request` with the appointments API (src/api/appointmentsProtocol.ts) as they do.
 */
export type Handoff = {
  whatsappUrl: string;
  /** The booking's values, as the appointments API takes them. */
  request: Omit<AppointmentRequest, 'source'>;
  summary: {
    dayLabel: string;
    timeLabel: string;
    dogName: string;
    ownerName: string;
    phone: string;
    service?: string;
  };
};

export type ChatErrorCode = 'busy' | 'timeout' | 'unavailable';

export type ChatStreamEvent =
  /** The next piece of the assistant's reply. */
  | { type: 'delta'; text: string }
  /** The assistant prepared a booking. */
  | { type: 'handoff'; handoff: Handoff }
  /** The reply is complete. */
  | { type: 'done' }
  /** The reply failed. `message` is in Spanish, ready to show to the visitor. */
  | { type: 'error'; code: ChatErrorCode; message: string };
