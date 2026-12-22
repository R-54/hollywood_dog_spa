import type Anthropic from '@anthropic-ai/sdk';

/** One visitor's conversation with the assistant. */
export type Session = {
  /** A random id for correlating log lines. Not secret. */
  id: string;
  /**
   * The conversation as sent to Claude, tool calls and thinking blocks included. Append-only: a
   * turn is added whole once it succeeds, and earlier messages are never edited.
   */
  messages: Anthropic.Beta.Messages.BetaMessageParam[];
  /** Messages the visitor has sent, for the per-session cap. */
  userTurns: number;
};
