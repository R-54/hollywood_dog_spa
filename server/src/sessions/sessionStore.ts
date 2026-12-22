import type Anthropic from '@anthropic-ai/sdk';

/** One visitor's conversation with the assistant. */
export type Session = {
  id: string;
  /**
   * The conversation as sent to Claude, tool calls and thinking blocks included. Append-only: a
   * turn is added whole once it succeeds, and earlier messages are never edited.
   */
  messages: Anthropic.Beta.Messages.BetaMessageParam[];
  /** Messages the visitor has sent, for the per-session cap. */
  userTurns: number;
};

/**
 * Where conversations are kept. The in-memory store suits a single server process; to run several,
 * implement this with a shared store such as Redis.
 */
export interface SessionStore {
  get(id: string): Promise<Session | undefined>;
  save(session: Session): Promise<void>;
  delete(id: string): Promise<void>;
  /** Releases timers or connections when the server shuts down. */
  close(): Promise<void>;
}
