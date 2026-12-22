import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { AssistantError } from './assistant.ts';
import { createClaudeAssistant } from './claudeAssistant.ts';

type Block = Record<string, unknown>;
type FakeReply = { content: Block[]; stop_reason: string; text?: string[] } | Error;

const usage = { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 2, cache_creation_input_tokens: 1 };

/** A client whose `beta.messages.stream` plays the given replies in order. */
function fakeClient(replies: FakeReply[]) {
  const requests: unknown[] = [];
  const stream = vi.fn((params: unknown) => {
    requests.push(structuredClone(params));
    const reply = replies.shift();
    if (!reply) throw new Error('No more fake replies');
    const listeners: ((delta: string) => void)[] = [];
    return {
      on: (_event: 'text', listener: (delta: string) => void) => listeners.push(listener),
      finalMessage: async () => {
        if (reply instanceof Error) throw reply;
        for (const delta of reply.text ?? []) listeners.forEach((listener) => listener(delta));
        return { content: reply.content, stop_reason: reply.stop_reason, usage };
      },
    };
  });
  return { client: { beta: { messages: { stream } } } as unknown as Anthropic, requests, stream };
}

const config = { CLAUDE_MODEL: 'claude-opus-5-5', CLAUDE_EFFORT: 'low', CLAUDE_MAX_TOKENS: 16000, CLAUDE_FALLBACKS: true } as const;
const clock = { now: () => new Date('2026-12-22T15:00:00Z') };
const user = { role: 'user' as const, content: '¿Abren el 25?' };

const callbacks = () => ({ onText: vi.fn<(delta: string) => void>(), onHandoff: vi.fn() });

describe('Claude assistant', () => {
  it('runs tools, feeds results back and streams the text of every request', async () => {
    const thinking = { type: 'thinking', thinking: '', signature: 'sig' };
    const toolUse = { type: 'tool_use', id: 'tu_1', name: 'get_availability', input: { from_date: '2026-12-25', days: 1 } };
    const { client, requests } = fakeClient([
      { content: [thinking, { type: 'text', text: 'Déjame revisar.' }, toolUse], stop_reason: 'tool_use', text: ['Déjame revisar.'] },
      { content: [{ type: 'text', text: 'Ese día cerramos por Navidad.' }], stop_reason: 'end_turn', text: ['Ese día cerramos por Navidad.'] },
    ]);
    const handlers = callbacks();

    const result = await createClaudeAssistant({ client, config, clock }).runTurn([user], handlers, new AbortController().signal);

    expect(handlers.onText.mock.calls.map(([delta]) => delta).join('')).toBe('Déjame revisar.\n\nEse día cerramos por Navidad.');
    expect(result.status).toBe('completed');
    if (result.status !== 'completed') return;
    expect(result.usage).toMatchObject({ requests: 2, inputTokens: 20, cacheReadTokens: 4 });
    // The assistant's content is kept exactly as returned, thinking block included.
    expect(result.messages[0]).toEqual({ role: 'assistant', content: [thinking, { type: 'text', text: 'Déjame revisar.' }, toolUse] });
    const toolResult = (result.messages[1] as unknown as { content: Block[] }).content[0]!;
    expect(toolResult).toMatchObject({ type: 'tool_result', tool_use_id: 'tu_1' });
    expect(toolResult.is_error).toBeUndefined();
    expect(JSON.parse(toolResult.content as string).dias[0]).toMatchObject({ fecha: '2026-12-25', abierto: false });

    const [firstRequest] = requests as Record<string, unknown>[];
    expect(firstRequest).toMatchObject({
      model: 'claude-opus-5-5',
      output_config: { effort: 'low' },
      cache_control: { type: 'ephemeral' },
      fallbacks: 'default',
      betas: ['server-side-fallback-2026-07-01'],
    });
  });

  it('returns tool errors to the model instead of failing', async () => {
    const toolUse = { type: 'tool_use', id: 'tu_1', name: 'prepare_appointment', input: { date: '2026-12-25' } };
    const { client } = fakeClient([
      { content: [toolUse], stop_reason: 'tool_use' },
      { content: [{ type: 'text', text: 'Faltan datos.' }], stop_reason: 'end_turn' },
    ]);
    const result = await createClaudeAssistant({ client, config, clock }).runTurn([user], callbacks(), new AbortController().signal);
    if (result.status !== 'completed') throw new Error('expected a completed turn');
    expect((result.messages[1] as unknown as { content: Block[] }).content[0]).toMatchObject({ is_error: true });
  });

  it('stops on a refusal', async () => {
    const { client } = fakeClient([{ content: [], stop_reason: 'refusal' }]);
    const result = await createClaudeAssistant({ client, config, clock }).runTurn([user], callbacks(), new AbortController().signal);
    expect(result.status).toBe('refused');
  });

  it('does not run a tool call cut off by max_tokens', async () => {
    const { client } = fakeClient([
      { content: [{ type: 'tool_use', id: 'tu_1', name: 'get_availability', input: {} }], stop_reason: 'max_tokens' },
    ]);
    await expect(
      createClaudeAssistant({ client, config, clock }).runTurn([user], callbacks(), new AbortController().signal),
    ).rejects.toThrow(AssistantError);
  });

  it('retries a dropped stream but not an API error', async () => {
    const dropped = fakeClient([new Error('socket hang up'), { content: [{ type: 'text', text: 'Hola' }], stop_reason: 'end_turn' }]);
    await createClaudeAssistant({ client: dropped.client, config, clock }).runTurn([user], callbacks(), new AbortController().signal);
    expect(dropped.stream).toHaveBeenCalledTimes(2);

    const apiError = new Anthropic.APIError(400, undefined, 'bad request', new Headers());
    const failing = fakeClient([apiError]);
    await expect(
      createClaudeAssistant({ client: failing.client, config, clock }).runTurn([user], callbacks(), new AbortController().signal),
    ).rejects.toBe(apiError);
    expect(failing.stream).toHaveBeenCalledOnce();
  });

  it('leaves out fallbacks when they are turned off', async () => {
    const { client, requests } = fakeClient([{ content: [{ type: 'text', text: 'Hola' }], stop_reason: 'end_turn' }]);
    await createClaudeAssistant({ client, config: { ...config, CLAUDE_FALLBACKS: false }, clock }).runTurn(
      [user],
      callbacks(),
      new AbortController().signal,
    );
    expect(requests[0]).not.toHaveProperty('fallbacks');
    expect(requests[0]).not.toHaveProperty('betas');
  });
});
