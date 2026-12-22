import { vi } from 'vitest';
import type { Handoff } from '../../../../shared/chatProtocol.ts';
import type { ToolContext } from './defineTool.ts';

/** Tuesday 22 December 2026, 9:00 in Mexico City. */
export const TEST_NOW = new Date('2026-12-22T15:00:00Z');

/** A tool context for tests: a fixed clock and a spy for handoffs. */
export function createTestContext(now: Date = TEST_NOW) {
  const onHandoff = vi.fn<(handoff: Handoff) => void>();
  const context: ToolContext = { clock: { now: () => now }, onHandoff };
  return { context, onHandoff };
}
