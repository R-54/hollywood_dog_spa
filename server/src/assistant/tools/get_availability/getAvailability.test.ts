import { describe, expect, it } from 'vitest';
import { ToolError } from '../defineTool.ts';
import { createTestContext } from '../testContext.ts';
import { getAvailabilityTool } from './getAvailability.ts';

const run = async (input: unknown) => JSON.parse(await getAvailabilityTool.create(createTestContext().context).run(input));

describe('get_availability', () => {
  it('gives today’s date at the salon and marks holidays', async () => {
    const result = await run({ days: 5 });
    expect(result.ahora.fecha).toBe('2026-12-22');
    expect(result.citas_hasta).toBe('2027-01-31');
    expect(result.dias).toHaveLength(5);
    expect(result.dias[3]).toMatchObject({ fecha: '2026-12-25', abierto: false, motivo: 'Día festivo: Navidad' });
    expect(result.dias[0].horarios).not.toContain('09:00');
  });

  it('defaults to a week from today', async () => {
    expect((await run({})).dias).toHaveLength(7);
  });

  it('starts from the requested date and stops at the end of the booking window', async () => {
    const result = await run({ from_date: '2027-01-30', days: 7 });
    expect(result.dias.map((day: { fecha: string }) => day.fecha)).toEqual(['2027-01-30', '2027-01-31']);
  });

  it('warns when the range is past the booking window', async () => {
    const result = await run({ from_date: '2027-05-01' });
    expect(result.dias).toEqual([]);
    expect(result.aviso).toMatch(/hasta el/);
  });

  it.each([{ days: 90 }, { from_date: 'mañana' }, { extra: true }])('rejects malformed input %j', async (input) => {
    await expect(getAvailabilityTool.create(createTestContext().context).run(input)).rejects.toThrow(ToolError);
  });
});
