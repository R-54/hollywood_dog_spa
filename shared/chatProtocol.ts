/**
 * The contract between the chat widget and the chat server: `POST /api/chat` takes a
 * `ChatRequest` and answers with a stream of server-sent events, one `ChatStreamEvent` each
 * (the SSE `event` field is its `type`, and `data` the JSON of the whole event).
 */

export const CHAT_ENDPOINT = '/api/chat';

/** The longest message a visitor can send. */
export const MAX_MESSAGE_LENGTH = 500;

/**
 * The longest session token the server accepts. Tokens grow with the conversation, and the
 * server's per-session message limit keeps them well under this.
 */
export const MAX_SESSION_TOKEN_LENGTH = 1_000_000;

export type ChatRequest = {
  /**
   * The conversation so far, as the last `session` event gave it: encrypted by the server, so the
   * browser can't read or change it. Omit on the first message.
   */
  sessionToken?: string;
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

export type ChatErrorCode = 'busy' | 'timeout' | 'unavailable' | 'session_limit';

export type ChatStreamEvent =
  /** The conversation including this reply, to send back as `sessionToken` with the next message. */
  | { type: 'session'; token: string }
  /** The next piece of the assistant's reply. */
  | { type: 'delta'; text: string }
  /** The assistant prepared a booking. */
  | { type: 'handoff'; handoff: Handoff }
  /** The reply is complete. */
  | { type: 'done' }
  /** The reply failed. `message` is in Spanish, ready to show to the visitor. */
  | { type: 'error'; code: ChatErrorCode; message: string };
