import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import type { Handoff } from '@/api/chatProtocol.ts';
import { env } from '@/server/env.ts';
import { buildSystemPrompt } from './systemPrompt.ts';
import { createTools } from './tools.ts';

export type MessageParam = Anthropic.Beta.Messages.BetaMessageParam;

const MAX_TOKENS = 16000;
/** Requests per visitor message: enough to check availability, book and answer. */
const MAX_REQUESTS_PER_TURN = 6;

/** Built once from the shared business data. It holds nothing that changes per request, so it stays cached. */
const SYSTEM = buildSystemPrompt();

let client: Anthropic | undefined;
/** Created on first use, so building the app (which loads this module) needs no credentials. */
const getClient = () => (client ??= new Anthropic());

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

export type TurnResult = { status: 'completed' | 'refused'; usage: TurnUsage };

/**
 * Answers one visitor message. `conversation` is the earlier chat plus the new message, in Claude's
 * format. The SDK's tool runner calls Claude, runs the tools it asks for and loops until it answers.
 * Rejects when the request fails or `signal` aborts.
 */
export async function runTurn(
  conversation: MessageParam[],
  { onText, onHandoff }: TurnCallbacks,
  signal: AbortSignal,
): Promise<TurnResult> {
  const runner = getClient().beta.messages.toolRunner(
    {
      model: env.CLAUDE_MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM,
      tools: createTools({ now: () => new Date(), onHandoff }),
      messages: conversation,
      output_config: { effort: env.CLAUDE_EFFORT },
      // Caches the system prompt, tools and history, so each request only pays for what's new.
      cache_control: { type: 'ephemeral' },
      max_iterations: MAX_REQUESTS_PER_TURN,
      stream: true,
      // Send the whole chat with every request, as before, rather than have the API keep it between requests.
      thread: false,
    },
    { signal },
  );

  const usage: TurnUsage = { requests: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
  let last: Anthropic.Beta.Messages.BetaMessage | undefined;
  // Text from successive requests ("Déjame revisar…" then the answer) is one reply: separate the parts
  // with a blank line.
  let hasText = false;

  for await (const stream of runner) {
    let gapPending = hasText;
    stream.on('text', (delta) => {
      if (gapPending) {
        onText('\n\n');
        gapPending = false;
      }
      hasText = true;
      onText(delta);
    });

    last = await stream.finalMessage();
    usage.requests += 1;
    usage.inputTokens += last.usage.input_tokens;
    usage.outputTokens += last.usage.output_tokens;
    usage.cacheReadTokens += last.usage.cache_read_input_tokens ?? 0;
    usage.cacheWriteTokens += last.usage.cache_creation_input_tokens ?? 0;
  }

  // The runner stops without running tools on a refusal, a reply cut off by max_tokens, or the end of
  // its requests. Only a refusal gets its own message; running out of requests mid-task is a failure.
  if (last?.stop_reason === 'refusal') return { status: 'refused', usage };
  if (!last || last.stop_reason === 'tool_use') {
    throw new Error(`The turn needed more than ${MAX_REQUESTS_PER_TURN} requests.`);
  }
  return { status: 'completed', usage };
}
