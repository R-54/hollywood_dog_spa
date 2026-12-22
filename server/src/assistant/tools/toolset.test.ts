import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { defineTool, ToolError } from './defineTool.ts';
import { createTestContext } from './testContext.ts';
import { createToolset, TOOLS } from './toolset.ts';

const echoTool = defineTool({
  name: 'echo',
  description: 'Repeats the text.',
  schema: z.strictObject({ text: z.string() }),
  run: async ({ text }) => {
    if (text === 'fix me') throw new ToolError('Corrige el texto.');
    if (text === 'crash') throw new Error('bug');
    return text;
  },
});

const toolUse = (name: string, input: unknown) => ({ type: 'tool_use' as const, id: 'tu_1', name, input });

describe('createToolset', () => {
  it('lists every registered tool, in a fixed order', () => {
    const { definitions } = createToolset(createTestContext().context);
    expect(definitions.map((definition) => definition.name)).toEqual(['get_availability', 'prepare_appointment']);
    expect(TOOLS.map((tool) => tool.name)).toEqual(['get_availability', 'prepare_appointment']);
  });

  it('describes each tool with a JSON Schema built from its Zod schema', () => {
    const [definition] = createToolset(createTestContext().context, [echoTool]).definitions;
    expect(definition).toMatchObject({
      name: 'echo',
      eager_input_streaming: true,
      input_schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
    });
    expect(definition?.input_schema).not.toHaveProperty('$schema');
  });

  it('runs a tool and returns its result', async () => {
    const toolset = createToolset(createTestContext().context, [echoTool]);
    expect(await toolset.execute(toolUse('echo', { text: 'hola' }))).toEqual({
      type: 'tool_result',
      tool_use_id: 'tu_1',
      content: 'hola',
    });
  });

  it.each([
    ['an unknown tool', toolUse('nope', {}), /desconocida/],
    ['invalid input', toolUse('echo', { text: 3 }), /Datos inválidos/],
    ['a ToolError', toolUse('echo', { text: 'fix me' }), /Corrige el texto/],
  ])('returns %s to the model as an error result', async (_case, call, message) => {
    const result = await createToolset(createTestContext().context, [echoTool]).execute(call);
    expect(result).toMatchObject({ is_error: true, content: expect.stringMatching(message) });
  });

  it('fails the turn on an unexpected error', async () => {
    const toolset = createToolset(createTestContext().context, [echoTool]);
    await expect(toolset.execute(toolUse('echo', { text: 'crash' }))).rejects.toThrow('bug');
  });
});
