/**
 * The contract between the chat widget and the chat server: `POST /api/chat` takes a
 * `ChatRequest` and answers with a stream of server-sent events, one `ChatStreamEvent` each
 * (the SSE `event` field is its `type`, and `data` the JSON of the whole event).
 */

export const CHAT_ENDPOINT = '/api/chat';

/** The longest message a visitor can send. */
export const MAX_MESSAGE_LENGTH = 500;

export type ChatRequest = {
  /** Omit on the first message. The server starts a session and sends its id in a `session` event. */
  sessionId?: string;
  message: string;
};

/** A booking ready to send: the visitor opens `whatsappUrl` to send it to the salon. */
export type Handoff = {
  whatsappUrl: string;
  summary: {
    dayLabel: string;
    timeLabel: string;
    dogName: string;
    ownerName: string;
    phone: string;
    service?: string;
  };
};

export type ChatErrorCode = 'busy' | 'unavailable' | 'session_limit';

export type ChatStreamEvent =
  /** The session this conversation belongs to. Sent when a session starts (or restarts after expiring). */
  | { type: 'session'; sessionId: string }
  /** The next piece of the assistant's reply. */
  | { type: 'delta'; text: string }
  /** The assistant prepared a booking. */
  | { type: 'handoff'; handoff: Handoff }
  /** The reply is complete. */
  | { type: 'done' }
  /** The reply failed. `message` is in Spanish, ready to show to the visitor. */
  | { type: 'error'; code: ChatErrorCode; message: string };
