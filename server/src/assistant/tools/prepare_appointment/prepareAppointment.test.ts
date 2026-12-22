import { describe, expect, it } from 'vitest';
import { BUSINESS } from '../../../../../shared/business.ts';
import { formatTime } from '../../../../../shared/schedule.ts';
import { ToolError } from '../defineTool.ts';
import { createTestContext } from '../testContext.ts';
import { prepareAppointmentTool } from './prepareAppointment.ts';

const VALID = {
  date: '2026-12-28',
  time: '10:00',
  dog_name: 'Toby',
  owner_name: 'Carlos Gómez',
  phone: '55 1234 5678',
};

function setup() {
  const { context, onHandoff } = createTestContext();
  return { tool: prepareAppointmentTool.create(context), onHandoff };
}

describe('prepare_appointment', () => {
  it.each([
    ['a holiday', { date: '2026-12-25' }, /Navidad/],
    ['a time outside the hours', { date: '2026-12-26', time: '09:00' }, /no es un horario disponible/],
    ['a past date', { date: '2026-12-21' }, /ya pasó/],
    ['a time already past today', { date: '2026-12-22', time: '09:00' }, /no es un horario disponible/],
    ['a date beyond the booking window', { date: '2027-03-01' }, /hasta el/],
    ['a date that doesn’t exist', { date: '2027-02-30' }, /no existe/],
    ['a short phone number', { phone: '5512' }, /dígitos/],
    ['an unknown service', { service_id: 'spa-de-gatos' }, /Datos inválidos/],
    ['a missing name', { dog_name: '  ' }, /Datos inválidos/],
  ])('rejects %s', async (_case, override, message) => {
    const { tool, onHandoff } = setup();
    const result = tool.run({ ...VALID, ...override });
    await expect(result).rejects.toThrow(ToolError);
    await expect(result).rejects.toThrow(message);
    expect(onHandoff).not.toHaveBeenCalled();
  });

  it('hands the booking off with a prefilled WhatsApp link', async () => {
    const { tool, onHandoff } = setup();
    expect(await tool.run({ ...VALID, service_id: 'banos' })).toMatch(/Enviar por WhatsApp/);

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

    const url = new URL(handoff.whatsappUrl);
    expect(`${url.origin}${url.pathname}`).toBe(BUSINESS.whatsapp.href);
    const text = url.searchParams.get('text');
    expect(text).toContain('• Servicio: Baños');
    expect(text).toContain('• Día: Lunes, 28 de diciembre');
    expect(text).toContain('• Perrito: Toby');
  });

  it('leaves out the service line when none was chosen', async () => {
    const { tool, onHandoff } = setup();
    await tool.run(VALID);
    expect(onHandoff.mock.calls[0]![0].summary).not.toHaveProperty('service');
  });
});
