import type Anthropic from '@anthropic-ai/sdk';
import { ToolError, type ToolContext, type ToolFactory } from './defineTool.ts';
import { getAvailabilityTool } from './get_availability/getAvailability.ts';
import { prepareAppointmentTool } from './prepare_appointment/prepareAppointment.ts';

/**
 * Every tool the assistant can use. To add one, create its folder next to the others and list
 * it here. The order is fixed so the tool definitions, sent first in every request, stay cached.
 */
export const TOOLS: readonly ToolFactory[] = [getAvailabilityTool, prepareAppointmentTool];

export type Toolset = {
  definitions: Anthropic.Beta.Messages.BetaTool[];
  /** Runs one tool call and returns its result for Claude. Rejects only on unexpected errors. */
  execute(toolUse: Anthropic.Beta.Messages.BetaToolUseBlock): Promise<Anthropic.Beta.Messages.BetaToolResultBlockParam>;
};

/** The tools ready for one visitor message. `tools` defaults to `TOOLS`; tests pass their own. */
export function createToolset(context: ToolContext, tools: readonly ToolFactory[] = TOOLS): Toolset {
  const ready = tools.map((tool) => tool.create(context));
  const byName = new Map(ready.map((tool) => [tool.definition.name, tool]));

  return {
    definitions: ready.map((tool) => tool.definition),

    async execute(toolUse) {
      const error = (content: string) => ({ type: 'tool_result' as const, tool_use_id: toolUse.id, is_error: true, content });

      const tool = byName.get(toolUse.name);
      if (!tool) return error(`Herramienta desconocida: ${toolUse.name}`);
      try {
        return { type: 'tool_result', tool_use_id: toolUse.id, content: await tool.run(toolUse.input) };
      } catch (cause) {
        // The model can correct its input; anything else is a bug and fails the turn.
        if (cause instanceof ToolError) return error(cause.message);
        throw cause;
      }
    },
  };
}
