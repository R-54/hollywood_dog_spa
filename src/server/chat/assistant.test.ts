import { beforeEach, describe, expect, it, vi } from 'vitest';

type FakeReply = { stop_reason: string; text?: string[] };

const { toolRunner } = vi.hoisted(() => {
  // assistant.ts reads its settings when it loads: test the defaults, whatever the shell has set.
  delete process.env.CLAUDE_MODEL;
  delete process.env.CLAUDE_EFFORT;
  return { toolRunner: vi.fn() };
});

// Only the tool runner is faked: the SDK's own loop isn't under test, this file's use of it is.
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    beta = { messages: { toolRunner } };
  },
}));

const { runTurn } = await import('./assistant.ts');

const usage = { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 2, cache_creation_input_tokens: 1 };

/** A runner that yields one stream per reply, each playing its text before it resolves. */
function playReplies(replies: FakeReply[]) {
  toolRunner.mockImplementation(() => ({
    async *[Symbol.asyncIterator]() {
      for (const reply of replies) {
        const listeners: ((delta: string) => void)[] = [];
        yield {
          on: (_event: 'text', listener: (delta: string) => void) => listeners.push(listener),
          finalMessage: async () => {
            for (const delta of reply.text ?? []) listeners.forEach((listener) => listener(delta));
            return { content: [], stop_reason: reply.stop_reason, usage };
          },
        };
      }
    },
  }));
}

const conversation = [{ role: 'user' as const, content: '¿Abren el 25?' }];
const callbacks = () => ({ onText: vi.fn<(delta: string) => void>(), onHandoff: vi.fn() });

beforeEach(() => {
  toolRunner.mockReset();
});

describe('runTurn', () => {
  it('streams the text of every request as one reply and adds up the usage', async () => {
    playReplies([
      { stop_reason: 'tool_use', text: ['Déjame ', 'revisar.'] },
      { stop_reason: 'end_turn', text: ['Ese día cerramos por Navidad.'] },
    ]);
    const handlers = callbacks();

    const result = await runTurn(conversation, handlers, new AbortController().signal);

    expect(handlers.onText.mock.calls.map(([delta]) => delta).join('')).toBe('Déjame revisar.\n\nEse día cerramos por Navidad.');
    expect(result).toEqual({
      status: 'completed',
      usage: { requests: 2, inputTokens: 20, outputTokens: 10, cacheReadTokens: 4, cacheWriteTokens: 2 },
    });
  });

  it('sends the whole chat with the salon’s tools, cached and streamed', async () => {
    playReplies([{ stop_reason: 'end_turn', text: ['Hola'] }]);
    const signal = new AbortController().signal;
    await runTurn(conversation, callbacks(), signal);

    const [params, options] = toolRunner.mock.calls[0]!;
    expect(params).toMatchObject({
      model: 'claude-haiku-5-5',
      output_config: { effort: 'low' },
      cache_control: { type: 'ephemeral' },
      messages: conversation,
      max_iterations: 6,
      stream: true,
      thread: false,
    });
    expect(params.tools.map((tool: { name: string }) => tool.name)).toEqual(['get_availability', 'prepare_appointment']);
    expect(options).toEqual({ signal });
  });

  it('reports a refusal', async () => {
    playReplies([{ stop_reason: 'refusal' }]);
    expect((await runTurn(conversation, callbacks(), new AbortController().signal)).status).toBe('refused');
  });

  it('fails a turn that ran out of requests with tools still to run', async () => {
    playReplies([{ stop_reason: 'tool_use' }]);
    await expect(runTurn(conversation, callbacks(), new AbortController().signal)).rejects.toThrow(/more than 6/);
  });
});
