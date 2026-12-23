import { describe, expect, it, vi } from 'vitest';
import { BUSINESS } from '@/domain/business.ts';
import type { Handoff } from '@/api/chatProtocol.ts';
import { formatTime } from '@/domain/schedule.ts';
import { createTools } from './tools.ts';

/** Tuesday 22 December 2026, 9:00 in Mexico City. */
const TEST_NOW = new Date('2026-12-22T15:00:00Z');

function setup() {
  const onHandoff = vi.fn<(handoff: Handoff) => void>();
  const [getAvailability, prepareAppointment] = createTools({ now: () => TEST_NOW, onHandoff });
  // What the tool runner does with a call: validate the input against the schema, then run.
  const call = async <Input,>(tool: { parse: (input: unknown) => Input; run: (args: Input) => unknown }, input: unknown) =>
    tool.run(tool.parse(input));
  return {
    onHandoff,
    availability: async (input: unknown) => JSON.parse((await call(getAvailability, input)) as string),
    book: (input: unknown) => call(prepareAppointment, input),
  };
}

describe('get_availability', () => {
  it('gives today’s date at the salon and marks holidays', async () => {
    const result = await setup().availability({ days: 5 });
    expect(result.ahora.fecha).toBe('2026-12-22');
    expect(result.citas_hasta).toBe('2027-01-31');
    expect(result.dias).toHaveLength(5);
    expect(result.dias[3]).toMatchObject({ fecha: '2026-12-25', abierto: false, motivo: 'Día festivo: Navidad' });
    expect(result.dias[0].horarios).not.toContain('09:00');
  });

  it('defaults to a week from today', async () => {
    expect((await setup().availability({})).dias).toHaveLength(7);
  });

  it('starts from the requested date and stops at the end of the booking window', async () => {
    const result = await setup().availability({ from_date: '2027-01-30', days: 7 });
    expect(result.dias.map((day: { fecha: string }) => day.fecha)).toEqual(['2027-01-30', '2027-01-31']);
  });

  it('warns when the range is past the booking window', async () => {
    const result = await setup().availability({ from_date: '2027-05-01' });
    expect(result.dias).toEqual([]);
    expect(result.aviso).toMatch(/hasta el/);
  });

  it.each([{ days: 90 }, { from_date: 'mañana' }, { extra: true }])('rejects malformed input %j', async (input) => {
    await expect(setup().availability(input)).rejects.toThrow();
  });
});

describe('prepare_appointment', () => {
  const VALID = {
    date: '2026-12-28',
    time: '10:00',
    dog_name: 'Toby',
    owner_name: 'Carlos Gómez',
    phone: '55 1234 5678',
  };

  it.each([
    ['a holiday', { date: '2026-12-25' }, /Navidad/],
    ['a time outside the hours', { date: '2026-12-26', time: '09:00' }, /no es un horario disponible/],
    ['a past date', { date: '2026-12-21' }, /ya pasó/],
    ['a time already past today', { date: '2026-12-22', time: '09:00' }, /no es un horario disponible/],
    ['a date beyond the booking window', { date: '2027-03-01' }, /hasta el/],
    ['a date that doesn’t exist', { date: '2027-02-30' }, /no existe/],
    ['a short phone number', { phone: '5512' }, /dígitos/],
    ['an unknown service', { service_id: 'spa-de-gatos' }, /service_id/],
    ['a missing name', { dog_name: '  ' }, /dog_name/],
  ])('rejects %s', async (_case, override, message) => {
    const { book, onHandoff } = setup();
    await expect(book({ ...VALID, ...override })).rejects.toThrow(message);
    expect(onHandoff).not.toHaveBeenCalled();
  });

  it('hands the booking off with a prefilled WhatsApp link', async () => {
    const { book, onHandoff } = setup();
    expect(await book({ ...VALID, service_id: 'banos' })).toMatch(/Enviar por WhatsApp/);

    expect(onHandoff).toHaveBeenCalledOnce();
    const handoff = onHandoff.mock.calls[0]![0];
    expect(handoff.summary).toEqual({
      dayLabel: 'Lunes, 28 de diciembre',
      timeLabel: formatTime('10:00'),
      dogName: 'Toby',
      ownerName: 'Carlos Gómez',
      phone: '55 1234 5678',
      service: 'Baños',
    });
    // The values the page records with the appointments API.
    expect(handoff.request).toEqual({
      date: '2026-12-28',
      time: '10:00',
      dogName: 'Toby',
      ownerName: 'Carlos Gómez',
      phone: '55 1234 5678',
      serviceId: 'banos',
    });

    const url = new URL(handoff.whatsappUrl);
    expect(`${url.origin}${url.pathname}`).toBe(BUSINESS.whatsapp.href);
    const text = url.searchParams.get('text');
    expect(text).toContain('• Servicio: Baños');
    expect(text).toContain('• Día: Lunes, 28 de diciembre');
    expect(text).toContain('• Perrito: Toby');
  });

  it('leaves out the service line when none was chosen', async () => {
    const { book, onHandoff } = setup();
    await book(VALID);
    expect(onHandoff.mock.calls[0]![0].summary).not.toHaveProperty('service');
  });
});

describe('createTools', () => {
  it('lists the tools in a fixed order, with JSON Schemas and eager input streaming', () => {
    const tools = createTools({ now: () => TEST_NOW, onHandoff: vi.fn() });
    expect(tools.map((tool) => tool.name)).toEqual(['get_availability', 'prepare_appointment']);
    for (const tool of tools) {
      expect(tool).toMatchObject({ eager_input_streaming: true, input_schema: { type: 'object' } });
    }
  });
});
