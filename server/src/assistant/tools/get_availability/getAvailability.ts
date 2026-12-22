import { z } from 'zod';
import { formatTime, getAvailableDays, getSalonNow, type AvailableDay } from '../../../../../shared/schedule.ts';
import { defineTool } from '../defineTool.ts';
import { dateValueSchema } from '../schemas.ts';

const DEFAULT_DAYS = 7;
const MAX_DAYS = 31;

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

/** Today's date and time at the salon, and the open days and times, so the model never guesses dates. */
export const getAvailabilityTool = defineTool({
  name: 'get_availability',
  description:
    'Consulta la fecha y hora actuales en el salón (Ciudad de México) y los días y horarios disponibles para citas. ' +
    'Úsala siempre antes de hablar de una fecha (hoy, mañana, el sábado, una fecha concreta), de decir si un día está abierto ' +
    'o de ofrecer horarios. Devuelve los días festivos y cerrados con su motivo.',
  schema: z.strictObject({
    from_date: dateValueSchema.optional().describe('Primer día a consultar, "YYYY-MM-DD". Por defecto, hoy.'),
    days: z
      .number()
      .int()
      .min(1)
      .max(MAX_DAYS)
      .optional()
      .describe(`Cuántos días consultar desde from_date (1 a ${MAX_DAYS}). Por defecto, ${DEFAULT_DAYS}.`),
  }),
  run: ({ from_date, days = DEFAULT_DAYS }, { clock }) => {
    const now = clock.now();
    const salonNow = getSalonNow(now);
    const calendar = getAvailableDays(now);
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
