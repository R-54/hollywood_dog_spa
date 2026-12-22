import type Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import type { Handoff } from '../../../../shared/chatProtocol.ts';
import type { Clock } from '../../lib/clock.ts';

/** A problem with a tool call the model can fix, such as a closed day. Its message goes back to the model. */
export class ToolError extends Error {}

/** What a tool can use while it runs. Built for each visitor message. */
export type ToolContext = {
  clock: Clock;
  /** Shows the visitor the button that sends a booking to the salon on WhatsApp. */
  onHandoff: (handoff: Handoff) => void;
};

/** A tool ready for one visitor message. */
export type ChatTool = {
  definition: Anthropic.Beta.Messages.BetaTool;
  /** Validates the model's input and runs the tool. Rejects with `ToolError` for input the model should correct. */
  run(input: unknown): Promise<string>;
};

/** A tool's static definition, which becomes a `ChatTool` once given the message's context. */
export type ToolFactory = {
  name: string;
  create(context: ToolContext): ChatTool;
};

/**
 * Defines a tool from a Zod schema. The schema is the single source of the input's JSON Schema
 * (sent to Claude) and of its validation (before `run`). `run` may be async, for tools that
 * call other services.
 */
export function defineTool<Schema extends z.ZodType>(spec: {
  name: string;
  description: string;
  schema: Schema;
  run: (input: z.infer<Schema>, context: ToolContext) => string | Promise<string>;
}): ToolFactory {
  const inputSchema = z.toJSONSchema(spec.schema) as Record<string, unknown>;
  delete inputSchema.$schema;

  const definition: Anthropic.Beta.Messages.BetaTool = {
    name: spec.name,
    description: spec.description,
    input_schema: inputSchema as Anthropic.Beta.Messages.BetaTool.InputSchema,
    // Inputs stream as they are generated; `run` validates them, since the API then doesn't.
    eager_input_streaming: true,
  };

  return {
    name: spec.name,
    create: (context) => ({
      definition,
      async run(input) {
        const parsed = spec.schema.safeParse(input);
        if (!parsed.success) throw new ToolError(`Datos inválidos: ${z.prettifyError(parsed.error)}`);
        return spec.run(parsed.data, context);
      },
    }),
  };
}
