import Anthropic from '@anthropic-ai/sdk';
import type { Config } from '../config.ts';
import type { Clock } from '../lib/clock.ts';
import { AssistantError, type Assistant, type MessageParam, type TurnUsage } from './assistant.ts';
import { buildSystemPrompt } from './systemPrompt.ts';
import { createToolset } from './tools/toolset.ts';

/** Requests per visitor message: enough to check availability, book and answer. */
const MAX_REQUESTS_PER_TURN = 6;
/** Re-issues of a request whose stream dropped or carried unparseable tool input. */
const MAX_STREAM_RETRIES = 2;
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

type Options = {
  client: Anthropic;
  config: Pick<Config, 'CLAUDE_MODEL' | 'CLAUDE_EFFORT' | 'CLAUDE_MAX_TOKENS' | 'CLAUDE_FALLBACKS'>;
  clock: Clock;
};

/** The assistant backed by Claude: a streaming tool-use loop over the salon's tools. */
export function createClaudeAssistant({ client, config, clock }: Options): Assistant {
  const system: Anthropic.Beta.Messages.BetaTextBlockParam[] = [{ type: 'text', text: buildSystemPrompt() }];

  /** One request, streaming its text. Re-issued when the stream fails before any text was sent. */
  async function request(
    messages: MessageParam[],
    tools: Anthropic.Beta.Messages.BetaTool[],
    onText: (delta: string) => void,
    signal: AbortSignal,
  ) {
    for (let attempt = 0; ; attempt++) {
      let sentText = false;
      const stream = client.beta.messages.stream(
        {
          model: config.CLAUDE_MODEL,
          max_tokens: config.CLAUDE_MAX_TOKENS,
          system,
          tools,
          messages,
          output_config: { effort: config.CLAUDE_EFFORT },
          // Caches the system prompt, tools and history, so each message only pays for what's new.
          cache_control: { type: 'ephemeral' },
          ...(config.CLAUDE_FALLBACKS ? { betas: [FALLBACK_BETA], fallbacks: 'default' as const } : {}),
        },
        { signal },
      );
      stream.on('text', (delta) => {
        sentText = true;
        onText(delta);
      });

      try {
        return await stream.finalMessage();
      } catch (error) {
        // API errors are already retried by the SDK where that helps. A dropped connection or
        // unparseable tool input isn't an API error: try again, unless the visitor saw part of it.
        if (error instanceof Anthropic.APIError || signal.aborted || sentText || attempt >= MAX_STREAM_RETRIES) {
          throw error;
        }
      }
    }
  }

  return {
    async runTurn(conversation, callbacks, signal) {
      const toolset = createToolset({ clock, onHandoff: callbacks.onHandoff });
      const newMessages: MessageParam[] = [];
      const usage: TurnUsage = { requests: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };

      // Text from successive requests ("Déjame revisar…" then the answer) is one reply: separate
      // the parts with a blank line.
      let hasText = false;
      let needsGap = false;
      const onText = (delta: string) => {
        if (needsGap) {
          callbacks.onText('\n\n');
          needsGap = false;
        }
        hasText = true;
        callbacks.onText(delta);
      };

      for (let i = 0; i < MAX_REQUESTS_PER_TURN; i++) {
        const message = await request([...conversation, ...newMessages], toolset.definitions, onText, signal);
        usage.requests += 1;
        usage.inputTokens += message.usage.input_tokens;
        usage.outputTokens += message.usage.output_tokens;
        usage.cacheReadTokens += message.usage.cache_read_input_tokens ?? 0;
        usage.cacheWriteTokens += message.usage.cache_creation_input_tokens ?? 0;

        // A refusal can cut a tool call off mid-input: never run that turn's tools.
        if (message.stop_reason === 'refusal') return { status: 'refused', usage };

        // Kept whole and unchanged, thinking blocks included: later requests must replay them as they were.
        newMessages.push({ role: 'assistant', content: message.content });
        if (message.stop_reason === 'pause_turn') continue;

        const toolUses = message.content.filter(
          (block): block is Anthropic.Beta.Messages.BetaToolUseBlock => block.type === 'tool_use',
        );
        if (toolUses.length === 0) return { status: 'completed', messages: newMessages, usage };

        // A tool input cut off by max_tokens can still look valid: don't act on it.
        if (message.stop_reason === 'max_tokens') throw new AssistantError('Tool input truncated by max_tokens.');

        // Tools run concurrently; their results go back in one message, in the order of the calls.
        const results = await Promise.all(toolUses.map((toolUse) => toolset.execute(toolUse)));
        newMessages.push({ role: 'user', content: results });
        if (hasText) needsGap = true;
      }

      throw new AssistantError(`The turn needed more than ${MAX_REQUESTS_PER_TURN} requests.`);
    },
  };
}
