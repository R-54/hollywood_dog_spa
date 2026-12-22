import 'server-only';
import { betaZodTool } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { SERVICE_CATALOG } from '@/domain/business.ts';
import { parseDateValue } from '@/domain/calendar.ts';
import type { Handoff } from '@/api/chatProtocol.ts';
import { formatTime, getAvailableDays, getSalonNow, type AvailableDay } from '@/domain/schedule.ts';
import { buildBookingMessage, buildWhatsAppUrl, isValidPhone, PHONE_DIGITS } from '@/domain/whatsapp.ts';

/*
 * The assistant's tools. The tool runner (assistant.ts) validates each call's input against its Zod
 * schema before `run`, and sends the message of anything `run` throws back to the model as an error
 * result, so a thrown Error (a closed day, a bad phone) is how a tool asks the model to fix its input.
 * To add a tool, define it here, return it from `createTools` and say when to use it in systemPrompt.ts.
 */

type ToolContext = {
  /** The current time, injected so tests can fix it. */
  now: () => Date;
  /** Shows the visitor the button that sends a booking to the salon on WhatsApp. */
  onHandoff: (handoff: Handoff) => void;
};

const DEFAULT_DAYS = 7;
const MAX_DAYS = 31;

const dateValueSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato YYYY-MM-DD.');
const timeValueSchema = z.string().regex(/^\d{2}:\d{2}$/, 'Usa el formato HH:mm en 24 horas.');

const SERVICE_IDS = SERVICE_CATALOG.map((service) => service.id) as [string, ...string[]];

/** "HH:mm" for a number of minutes since midnight. */
const toTimeValue = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

const closedReason = (day: AvailableDay) =>
  day.holiday ? `Día festivo: ${day.holiday}` : day.isToday ? 'Ya no quedan horarios hoy' : 'Cerrado';

const describeDay = (day: AvailableDay) => ({
  fecha: day.value,
  dia: day.label,
  ...(day.slots.length > 0
    ? { abierto: true, horarios: day.slots.map((slot) => slot.value) }
    : { abierto: false, motivo: closedReason(day) }),
});

/** The bookable day and slot for a date and time, or an error the model can explain to the visitor. */
function findSlot(date: string, time: string, now: Date) {
  if (!parseDateValue(date)) throw new Error(`La fecha ${date} no existe.`);

  const calendar = getAvailableDays(now);
  const day = calendar.find((candidate) => candidate.value === date);
  if (!day) {
    const today = calendar[0];
    throw new Error(
      today && date < today.value
        ? 'Esa fecha ya pasó.'
        : `Solo se pueden agendar citas hasta el ${calendar.at(-1)?.label ?? 'próximo mes'}.`,
    );
  }
  if (day.holiday) throw new Error(`El salón está cerrado el ${day.label} por ${day.holiday}.`);
  if (day.slots.length === 0) {
    throw new Error(day.isToday ? 'Ya no quedan horarios para hoy.' : `El salón está cerrado el ${day.label}.`);
  }

  const slot = day.slots.find((candidate) => candidate.value === time);
  if (!slot) {
    const open = day.slots.map((candidate) => candidate.value).join(', ');
    throw new Error(`Las ${time} no es un horario disponible el ${day.label}. Horarios disponibles: ${open}.`);
  }
  return { day, slot };
}

/** The tools for one visitor message, in a fixed order so their definitions stay in the prompt cache. */
export function createTools({ now, onHandoff }: ToolContext) {
  /** Today's date and time at the salon, and the open days and times, so the model never guesses dates. */
  const getAvailability = betaZodTool({
    name: 'get_availability',
    description:
      'Consulta la fecha y hora actuales en el salón (Ciudad de México) y los días y horarios disponibles para citas. ' +
      'Úsala siempre antes de hablar de una fecha (hoy, mañana, el sábado, una fecha concreta), de decir si un día está abierto ' +
      'o de ofrecer horarios. Devuelve los días festivos y cerrados con su motivo.',
    inputSchema: z.strictObject({
      from_date: dateValueSchema.optional().describe('Primer día a consultar, "YYYY-MM-DD". Por defecto, hoy.'),
      days: z
        .number()
        .int()
        .min(1)
        .max(MAX_DAYS)
        .optional()
        .describe(`Cuántos días consultar desde from_date (1 a ${MAX_DAYS}). Por defecto, ${DEFAULT_DAYS}.`),
    }),
    // Inputs stream as they are generated; the runner validates them against the schema.
    eager_input_streaming: true,
    run: ({ from_date, days = DEFAULT_DAYS }) => {
      const current = now();
      const salonNow = getSalonNow(current);
      const calendar = getAvailableDays(current);
      const today = calendar[0];
      const last = calendar.at(-1);
      if (!today || !last) throw new Error('The booking calendar is empty.');

      const start = from_date && from_date > today.value ? from_date : today.value;
      const range = calendar.filter((day) => day.value >= start).slice(0, days);

      return JSON.stringify({
        ahora: { fecha: salonNow.value, dia: today.label, hora: formatTime(toTimeValue(salonNow.minutes)) },
        citas_hasta: last.value,
        dias: range.map(describeDay),
        ...(range.length === 0 ? { aviso: `Solo se agendan citas hasta el ${last.label}.` } : {}),
      });
    },
  });

  /**
   * Checks the booking against the schedule (the model's word isn't enough), then gives the visitor
   * a WhatsApp link with the request. Staff confirm and continue the conversation there.
   */
  const prepareAppointment = betaZodTool({
    name: 'prepare_appointment',
    description:
      'Prepara la solicitud de cita y muestra al cliente un botón para enviarla al salón por WhatsApp, donde el personal la confirma. ' +
      'Úsala solo después de leerle al cliente todos los datos y de que responda que sí son correctos. ' +
      'Si devuelve un error, explícale el problema al cliente y pídele el dato correcto.',
    inputSchema: z.strictObject({
      date: dateValueSchema.describe('Día de la cita, "YYYY-MM-DD".'),
      time: timeValueSchema.describe('Hora de inicio, "HH:mm" en 24 horas, tal como la da get_availability.'),
      dog_name: z.string().trim().min(1).max(60).describe('Nombre del perrito.'),
      owner_name: z.string().trim().min(1).max(80).describe('Nombre del dueño.'),
      phone: z.string().trim().min(1).max(25).describe('Teléfono del dueño, tal como lo escribió.'),
      service_id: z.enum(SERVICE_IDS).optional().describe('Servicio elegido, si el cliente eligió uno.'),
    }),
    eager_input_streaming: true,
    run: (input) => {
      const { day, slot } = findSlot(input.date, input.time, now());
      if (!isValidPhone(input.phone)) {
        throw new Error(`El teléfono debe tener entre ${PHONE_DIGITS.min} y ${PHONE_DIGITS.max} dígitos.`);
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

  const tools: [typeof getAvailability, typeof prepareAppointment] = [getAvailability, prepareAppointment];
  return tools;
}
