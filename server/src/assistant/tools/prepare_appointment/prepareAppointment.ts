import { z } from 'zod';
import { SERVICE_CATALOG } from '../../../../../shared/business.ts';
import { parseDateValue } from '../../../../../shared/calendar.ts';
import type { Handoff } from '../../../../../shared/chatProtocol.ts';
import { getAvailableDays } from '../../../../../shared/schedule.ts';
import { buildBookingMessage, buildWhatsAppUrl, isValidPhone, PHONE_DIGITS } from '../../../../../shared/whatsapp.ts';
import { defineTool, ToolError } from '../defineTool.ts';
import { dateValueSchema, timeValueSchema } from '../schemas.ts';

const SERVICE_IDS = SERVICE_CATALOG.map((service) => service.id) as [string, ...string[]];

/** The bookable day and slot for a date and time, or a `ToolError` the model can explain to the visitor. */
function findSlot(date: string, time: string, now: Date) {
  if (!parseDateValue(date)) throw new ToolError(`La fecha ${date} no existe.`);

  const calendar = getAvailableDays(now);
  const day = calendar.find((candidate) => candidate.value === date);
  if (!day) {
    const today = calendar[0];
    throw new ToolError(
      today && date < today.value
        ? 'Esa fecha ya pasó.'
        : `Solo se pueden agendar citas hasta el ${calendar.at(-1)?.label ?? 'próximo mes'}.`,
    );
  }
  if (day.holiday) throw new ToolError(`El salón está cerrado el ${day.label} por ${day.holiday}.`);
  if (day.slots.length === 0) {
    throw new ToolError(day.isToday ? 'Ya no quedan horarios para hoy.' : `El salón está cerrado el ${day.label}.`);
  }

  const slot = day.slots.find((candidate) => candidate.value === time);
  if (!slot) {
    const open = day.slots.map((candidate) => candidate.value).join(', ');
    throw new ToolError(`Las ${time} no es un horario disponible el ${day.label}. Horarios disponibles: ${open}.`);
  }
  return { day, slot };
}

/**
 * Checks the booking against the schedule (the model's word isn't enough), then gives the visitor
 * a WhatsApp link with the request. Staff confirm and continue the conversation there.
 */
export const prepareAppointmentTool = defineTool({
  name: 'prepare_appointment',
  description:
    'Prepara la solicitud de cita y muestra al cliente un botón para enviarla al salón por WhatsApp, donde el personal la confirma. ' +
    'Úsala solo después de leerle al cliente todos los datos y de que responda que sí son correctos. ' +
    'Si devuelve un error, explícale el problema al cliente y pídele el dato correcto.',
  schema: z.strictObject({
    date: dateValueSchema.describe('Día de la cita, "YYYY-MM-DD".'),
    time: timeValueSchema.describe('Hora de inicio, "HH:mm" en 24 horas, tal como la da get_availability.'),
    dog_name: z.string().trim().min(1).max(60).describe('Nombre del perrito.'),
    owner_name: z.string().trim().min(1).max(80).describe('Nombre del dueño.'),
    phone: z.string().trim().min(1).max(25).describe('Teléfono del dueño, tal como lo escribió.'),
    service_id: z.enum(SERVICE_IDS).optional().describe('Servicio elegido, si el cliente eligió uno.'),
  }),
  run: (input, { clock, onHandoff }) => {
    const { day, slot } = findSlot(input.date, input.time, clock.now());
    if (!isValidPhone(input.phone)) {
      throw new ToolError(`El teléfono debe tener entre ${PHONE_DIGITS.min} y ${PHONE_DIGITS.max} dígitos.`);
    }

    const service = SERVICE_CATALOG.find((candidate) => candidate.id === input.service_id)?.title;
    const summary: Handoff['summary'] = {
      dayLabel: day.label,
      timeLabel: slot.label,
      dogName: input.dog_name,
      ownerName: input.owner_name,
      phone: input.phone,
      ...(service ? { service } : {}),
    };
    onHandoff({ whatsappUrl: buildWhatsAppUrl(buildBookingMessage(summary)), summary });

    return (
      'Listo: el cliente ya ve el botón "Enviar por WhatsApp" con estos datos. ' +
      'Dile que lo toque y envíe el mensaje para completar su solicitud, y que el personal le confirmará la cita por WhatsApp.'
    );
  },
});
