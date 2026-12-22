import type Anthropic from '@anthropic-ai/sdk';
import type { Handoff } from '../../../shared/chatProtocol.ts';

/**
 * What the chat service needs from an AI assistant. `claudeAssistant.ts` implements it with
 * Claude; tests use fakes. The conversation uses Claude's message format.
 */
export type MessageParam = Anthropic.Beta.Messages.BetaMessageParam;

export type TurnCallbacks = {
  /** The next piece of the reply's text, to stream to the visitor. */
  onText: (delta: string) => void;
  onHandoff: (handoff: Handoff) => void;
};

export type TurnUsage = {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
};

export type TurnResult =
  /** `messages` are the turn's new messages: replies, tool calls and tool results. */
  | { status: 'completed'; messages: MessageParam[]; usage: TurnUsage }
  /** The model declined to answer. */
  | { status: 'refused'; usage: TurnUsage };

/** Answers one visitor message. `conversation` is the history plus the new user message. */
export interface Assistant {
  runTurn(conversation: MessageParam[], callbacks: TurnCallbacks, signal: AbortSignal): Promise<TurnResult>;
}

/** A turn that can't finish cleanly, such as a tool call cut off by `max_tokens`. */
export class AssistantError extends Error {}
